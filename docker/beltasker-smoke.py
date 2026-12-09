"""Launch the built image with empty tmpfs data; never touch the live profile."""

import json
from pathlib import Path
import re
import subprocess
import time
import uuid

root = Path(__file__).resolve().parent.parent
name = "dsh-beltasker-smoke-" + uuid.uuid4().hex[:12]


def docker(*args):
    return subprocess.check_output(["docker", *args], cwd=root, text=True, stderr=subprocess.PIPE)


probe = r"""
const url = process.argv[1];
let response;
for(let attempt=0;attempt<30;attempt++) {
  try { response = await fetch(url, {redirect:'manual'}); break; }
  catch { await new Promise(resolve=>setTimeout(resolve,500)); }
}
if(!response) throw Error('Fresh web listener did not become ready');
const cookie = response.headers.getSetCookie().map(value => value.split(';',1)[0]).join('; ');
if (!cookie) throw Error('Native authentication cookie missing');
response = await fetch(new URL(response.headers.get('location') || '/',url), {headers:{Cookie:cookie}});
const html = await response.text();
if (!response.ok || !html.includes('dsh-plugin-beltasker')) throw Error('BelTasker client missing');
const origin = new URL(url).origin;
const result = await fetch(origin+'/api/dsh-project-kanban/board', {
 method:'POST', headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},
 body:JSON.stringify({type:'client-request',rpcId:'beltasker-smoke',method:'dsh-project-kanban/board',payload:{}})
});
const value=await result.json();
if(value.result?.error?.code!=='INVALID_ARGUMENT') throw Error('BelTasker backend route not registered');
const fs=await import('node:fs');
const profile=JSON.parse(fs.readFileSync('/data/.dsh/profiles/web/package.json'));
if(profile.dsh.profile.bundles.filter(name=>name==='dsh-plugin-beltasker').length!==1) throw Error('Wrong bundle count');
console.log('PASS: empty profile automatically enables one BelTasker bundle');
console.log('PASS: authenticated HTML includes the BelTasker frontend');
console.log('PASS: live BelTasker backend handles authenticated requests');
async function rpc(method,payload={}) {
 const response=await fetch(origin+'/api/'+method,{method:'POST',headers:{Cookie:cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({type:'client-request',rpcId:'fresh-integration',method,payload})});
 const value=await response.json();
 if(!value.result?.ok) throw Error('Fresh integration failed: '+method+' '+JSON.stringify(value.result?.error));
 return value.result.value;
}
for(const provider of ['kimi','glm']) {
 const saved=await rpc('subscriptions-keys.save',{provider,key:'synthetic-offline-test-key'});
 if(!saved.providers[provider].configured || !saved.providers[provider].models.length) throw Error('Key-only connection not activated');
}
for(const provider of ['kimi','glm']) await rpc('subscriptions-keys.remove',{provider});
const qwen=await rpc('subscriptions-qwen.status');
if(qwen.configured || qwen.state!=='idle') throw Error('Fresh Qwen state is not idle');
console.log('PASS: real native adapter registers/removes Kimi and Z.ai with key only, offline');
console.log('PASS: Qwen browser OAuth status is available on a clean profile');
"""

try:
    docker("run", "--detach", "--name", name, "--hostname", "dsh-smoke", "--add-host", "dsh-smoke:127.0.0.1", "--network", "none", "--read-only",
           "--cap-drop=ALL", "--security-opt=no-new-privileges", "--user", "1000:1000",
           "--tmpfs", "/data:rw,uid=1000,gid=1000,mode=0700",
           "--tmpfs", "/tmp:rw,noexec,nosuid,nodev", "--env", "NARB_DISABLE_NATIVE_CACHE=1",
           "--env", "DSH_TELEMETRY_MODE=DISABLED",
           "--mount", f"type=bind,src={root / 'docker/privacy.patch.yml'},dst=/etc/dsh/privacy.patch.yml,readonly",
           "deepseek-harness:local", "--profile", "web", "--patch", "/etc/dsh/privacy.patch.yml",
           "--port", "3080", "--no-open", "--public-url", "http://127.0.0.1:3080")
    for _ in range(90):
        result = subprocess.run(["docker", "logs", name], capture_output=True, text=True, check=True)
        logs = result.stdout + result.stderr
        urls = re.findall(r"dsh web:\s*(http://127\.0\.0\.1:3080/\S*)", logs)
        if urls:
            break
        if docker("inspect", "--format", "{{.State.Running}}", name).strip() != "true":
            safe_logs = re.sub(r"https?://\S+", "[URL withheld]", logs)
            raise RuntimeError("Fresh-profile Harness exited:\n" + safe_logs[-6000:])
        time.sleep(1)
    else:
        raise RuntimeError("Fresh-profile Harness did not start within 90 seconds.")
    result = subprocess.run(
        ["docker", "exec", "-i", name, "node", "--input-type=module", "-"],
        input="process.argv[1] = " + json.dumps(urls[-1]) + ";\n" + probe,
        capture_output=True, text=True,
    )
    if result.returncode:
        logs = subprocess.run(["docker", "logs", name], capture_output=True, text=True, check=True)
        diagnostic = re.sub(r"https?://\S+", "[URL withheld]", result.stderr + logs.stdout + logs.stderr)
        raise RuntimeError("Fresh-profile check failed:\n" + diagnostic[-9000:])
    print(result.stdout, end="")
finally:
    subprocess.run(["docker", "rm", "--force", name], capture_output=True, check=False)

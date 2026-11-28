// The portable Python hosts the console and tees output to the log inherited
// from Mago. Keeping this process alive also lets taskkill stop the whole tree.
export const COMFY_CONSOLE_SCRIPT = String.raw`
import ctypes
import json
import os
import signal
import subprocess
import sys
import traceback

request = json.loads(sys.argv[1])
console = None

def output(data):
    sys.stdout.buffer.write(data)
    sys.stdout.buffer.flush()
    if console is not None:
        console.write(data)

try:
    if os.name == "nt":
        kernel = ctypes.windll.kernel32
        # A detached process may have no console, even with windowsHide false.
        if not kernel.GetConsoleWindow() and not kernel.AllocConsole():
            raise ctypes.WinError()
        kernel.SetConsoleOutputCP(65001)
        mode = "Low VRAM" if request["lowVram"] else "Batch settings"
        kernel.SetConsoleTitleW("Mago - ComfyUI (" + mode + ")")
        console = open("CONOUT$", "wb", buffering=0)

    mode = "Low VRAM (--lowvram)" if request["lowVram"] else "Automatic (batch file settings)"
    output(("Mago - ComfyUI\nRequested memory mode: " + mode + "\n").encode("utf-8"))
    if request["lowVram"]:
        output(b"Check ComfyUI's 'Set vram state' startup message to confirm low VRAM is active.\n")
    output(b"Close this window to stop ComfyUI. Closing Mago leaves ComfyUI running.\n\n")
    output(("Command: " + subprocess.list2cmdline(request["command"]) + "\n\n").encode("utf-8"))
    child = subprocess.Popen(
        request["command"],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        env={**os.environ, "PYTHONUNBUFFERED": "1", "PYTHONIOENCODING": "utf-8"},
    )
    # Ctrl+C also reaches ComfyUI. Keep teeing until it finishes shutting down.
    signal.signal(signal.SIGINT, lambda *_: None)
    while True:
        data = child.stdout.read1(65536)
        if not data:
            break
        output(data)
    exit_code = child.wait()
    output(("\nComfyUI exited with code " + str(exit_code) + ".\n").encode("utf-8"))
except Exception:
    output(traceback.format_exc().encode("utf-8"))
    exit_code = 1
finally:
    if console is not None:
        console.close()

sys.exit(exit_code)
`;

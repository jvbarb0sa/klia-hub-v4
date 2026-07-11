import subprocess
import time

commands = [
    # VITE_SUPABASE_URL
    ["npx", "vercel", "env", "update", "VITE_SUPABASE_URL", "production", "--value", "https://uonwupumqgxpynwqgkgw.supabase.co", "--yes"],
    ["npx", "vercel", "env", "update", "VITE_SUPABASE_URL", "preview", "--value", "https://uonwupumqgxpynwqgkgw.supabase.co", "--yes"],
    ["npx", "vercel", "env", "update", "VITE_SUPABASE_URL", "development", "--value", "https://uonwupumqgxpynwqgkgw.supabase.co", "--yes"],
    # VITE_SUPABASE_PUBLISHABLE_KEY
    ["npx", "vercel", "env", "update", "VITE_SUPABASE_PUBLISHABLE_KEY", "production", "--value", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvbnd1cHVtcWd4cHlud3Fna2d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4Njc2MDYsImV4cCI6MjA4OTQ0MzYwNn0.rzhvrGoLgu16YeakJkhRgo_dEVxRBbclEP4x0WkNA0c", "--yes"],
    ["npx", "vercel", "env", "update", "VITE_SUPABASE_PUBLISHABLE_KEY", "preview", "--value", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvbnd1cHVtcWd4cHlud3Fna2d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4Njc2MDYsImV4cCI6MjA4OTQ0MzYwNn0.rzhvrGoLgu16YeakJkhRgo_dEVxRBbclEP4x0WkNA0c", "--yes"],
    ["npx", "vercel", "env", "update", "VITE_SUPABASE_PUBLISHABLE_KEY", "development", "--value", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvbnd1cHVtcWd4cHlud3Fna2d3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4Njc2MDYsImV4cCI6MjA4OTQ0MzYwNn0.rzhvrGoLgu16YeakJkhRgo_dEVxRBbclEP4x0WkNA0c", "--yes"]
]

for idx, cmd in enumerate(commands):
    print(f"Running command {idx+1}/{len(commands)}: {' '.join(cmd[:5])}...")
    try:
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        try:
            stdout, stderr = proc.communicate(timeout=6)
            print("Stdout:", stdout.strip())
            print("Stderr:", stderr.strip())
        except subprocess.TimeoutExpired:
            print("Timeout expired (expected, terminating process).")
            proc.terminate()
            stdout, stderr = proc.communicate()
            print("Stdout (after terminate):", stdout.strip())
            print("Stderr (after terminate):", stderr.strip())
        print(f"Command {idx+1} finished.")
    except Exception as e:
        print(f"Error executing command {idx+1}: {e}")

print("All env updates completed.")

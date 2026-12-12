# One-click start for the demo: MySQL (if available) + backend + frontend.
#   powershell -File start.ps1
# Optional: set DEALFLOW_TOOLS to a folder that holds Maven (apache-maven-*) and the MySQL data folder (mysqldata).
$root  = $PSScriptRoot
$tools = if ($env:DEALFLOW_TOOLS) { $env:DEALFLOW_TOOLS } else { Join-Path $env:USERPROFILE 'dealflow-tools' }

# Maven: use the one on PATH, otherwise the copy inside $tools
if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) {
  $maven = Get-ChildItem $tools -Directory -Filter 'apache-maven-*' -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $maven) { Write-Host "Maven not found. Install Maven (or put it in $tools) and try again." -ForegroundColor Red; exit 1 }
  $env:Path = "$($maven.FullName)\bin;$env:Path"
}

# MySQL: start it if it is installed but not running; otherwise fall back to the built-in H2 database
$runProfile = ''
if (-not (Get-Process mysqld -ErrorAction SilentlyContinue)) {
  $mysqld = Get-ChildItem 'C:\Program Files\MySQL\MySQL Server *\bin\mysqld.exe' -ErrorAction SilentlyContinue | Select-Object -First 1
  $data   = Join-Path $tools 'mysqldata'
  if ($mysqld -and (Test-Path $data)) {
    Write-Host "Starting MySQL..."
    Start-Process $mysqld.FullName -ArgumentList "--datadir=`"$data`"", "--console" -WindowStyle Hidden
    Start-Sleep 10
  } else {
    Write-Host "MySQL not found: using the built-in H2 database instead." -ForegroundColor Yellow
    $runProfile = '-Dspring-boot.run.profiles=h2'
  }
}

Write-Host "Starting backend (http://localhost:8080) and frontend (http://localhost:5173)..."
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$root\backend'; mvn spring-boot:run $runProfile"
Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd '$root\frontend'; if (-not (Test-Path node_modules)) { npm install }; npm run dev"
Start-Sleep 25
Start-Process 'http://localhost:5173'
Write-Host "Login: demo@dealflow.com / demo12345"

#!/usr/bin/env python3
"""Herramientas locales: credenciales y pruebas aisladas en PostgreSQL."""
import argparse
import os
from pathlib import Path
import secrets
import subprocess
import uuid

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)


def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def credentials():
    path = ROOT / '.env'
    if path.exists():
        print('Ya existe .env. Se conservan las credenciales de la instalación.')
        return
    path.write_text('DATABASE_PASSWORD=' + secrets.token_urlsafe(24) + '\nDEMO_PASSWORD=' + secrets.token_urlsafe(18) + '\nCOOKIE_SECURE=false\n')
    path.chmod(0o600)
    print('Credenciales generadas en .env. Usuario de administración: admin.')


def test(kind):
    env = os.environ.copy()
    if (ROOT / '.env').exists():
        env.update(dict(line.split('=', 1) for line in (ROOT / '.env').read_text().splitlines() if '=' in line and not line.startswith('#')))
    database = 'projectops_test_' + uuid.uuid4().hex[:12]
    container = 'projectops-e2e-' + uuid.uuid4().hex[:12]
    run(['docker', 'compose', 'up', '-d', 'db'], env=env)
    run(['docker', 'compose', 'exec', '-T', 'db', 'createdb', '-U', 'projectops', database], env=env)
    try:
        if kind == 'java':
            env['TEST_DATABASE_URL'] = 'jdbc:postgresql://db:5432/' + database
            args = ['docker', 'run', '--rm', '--network', 'projectops-pmo_default', '-v', str(ROOT / 'backend') + ':/app', '-v', 'projectops-maven-cache:/root/.m2', '-w', '/app']
            for key in ['TEST_DATABASE_URL', 'DATABASE_PASSWORD', 'DEMO_PASSWORD']:
                args += ['-e', key]
            run(args + ['maven:3.9-eclipse-temurin-21', 'mvn', '-B', 'verify'], env=env)
        else:
            run(['docker', 'compose', 'run', '-d', '--name', container, '-p', '127.0.0.1:8089:8080', '-e', 'DATABASE_URL=jdbc:postgresql://db:5432/' + database, 'api'], env=env)
            import time
            import urllib.request
            for attempt in range(45):
                try:
                    urllib.request.urlopen('http://127.0.0.1:8089/actuator/health', timeout=2)
                    break
                except (OSError, urllib.error.URLError):
                    time.sleep(1)
            else:
                raise RuntimeError('La API de pruebas no ha arrancado.')
            run(['npx', 'playwright', 'test'], cwd=ROOT / 'frontend', env=env)
    finally:
        if kind == 'e2e':
            subprocess.run(['docker', 'rm', '-f', container], check=False, stdout=subprocess.DEVNULL)
        run(['docker', 'compose', 'exec', '-T', 'db', 'dropdb', '-U', 'projectops', '--force', database], env=env)


parser = argparse.ArgumentParser()
parser.add_argument('action', choices=['init', 'test-java', 'test-e2e'])
action = parser.parse_args().action
if action == 'init':
    credentials()
else:
    test('java' if action == 'test-java' else 'e2e')

#!/usr/bin/env python3
"""Utilidades locales de configuración y validación de ProjectOps."""
import argparse
import getpass
import http.cookiejar
import json
import os
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path


# Configuración del entorno

ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = ROOT / ".env"
FRONTEND_DIR = ROOT / "frontend"
BACKEND_DIR = ROOT / "backend"

DATABASE_USER = "projectops"
DOCKER_NETWORK = "projectops-pmo_default"
MAVEN_IMAGE = "maven:3.9-eclipse-temurin-21"

API_PORT = 8089
API_URL = f"http://127.0.0.1:{API_PORT}"

PASSWORD_TOOL = [
    "-Dloader.main=es.projectops.config.PasswordTool",
    "-cp",
    "app.jar",
    "org.springframework.boot.loader.launch.PropertiesLauncher",
]

TEST_TYPES = {
    "test-java": ("java", "Java"),
    "test-visual": ("visual", "revisión visual"),
    "test-access": ("access", "control de acceso"),
    "test-e2e": ("e2e", "End-to-end"),
}


def run(args: list[str], **kwargs) -> subprocess.CompletedProcess:
    """Ejecuta un comando y comprueba su código de salida."""
    kwargs.setdefault("cwd", ROOT)
    kwargs.setdefault("check", True)

    return subprocess.run(args, **kwargs)


def load_environment() -> dict[str, str]:
    """Carga las variables locales de configuración."""
    env = os.environ.copy()

    if not ENV_FILE.exists():
        return env

    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()

        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        env[key.strip()] = value.strip()

    return env


def credentials() -> None:
    """Genera las credenciales iniciales de la instalación."""
    content = (
        f"DATABASE_PASSWORD={secrets.token_urlsafe(24)}\n"
        f"DEMO_PASSWORD={secrets.token_urlsafe(18)}\n"
        "COOKIE_SECURE=false\n"
    )

    try:
        descriptor = os.open(
            ENV_FILE,
            os.O_WRONLY | os.O_CREAT | os.O_EXCL,
            0o600,
        )
    except FileExistsError:
        print(
            "Ya existe .env. "
            "Se conservan las credenciales de la instalación."
        )
        return

    with os.fdopen(descriptor, "w", encoding="utf-8") as file:
        file.write(content)

    print("Credenciales generadas en .env.")
    print("Usuario de administración: admin.")


def wait_for_database(
    env: dict[str, str],
    timeout: int = 60,
) -> None:
    """Espera hasta que PostgreSQL acepte conexiones."""
    deadline = time.monotonic() + timeout

    while time.monotonic() < deadline:
        result = run(
            [
                "docker", "compose", "exec", "-T", "db",
                "pg_isready",
                "-h", "127.0.0.1",
                "-U", DATABASE_USER,
            ],
            env=env,
            check=False,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=10,
        )

        if result.returncode == 0:
            return

        time.sleep(1)

    raise RuntimeError("PostgreSQL no está disponible.")


def wait_for_api(timeout: int = 90) -> None:
    """Comprueba la disponibilidad de la API de pruebas."""
    deadline = time.monotonic() + timeout

    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(
                f"{API_URL}/actuator/health",
                timeout=2,
            ) as response:
                health = json.load(response)

                if health.get("status") == "UP":
                    return

        except (OSError, ValueError):
            pass

        time.sleep(1)

    raise RuntimeError("La API de pruebas no está disponible.")


def database_url(database: str) -> str:
    """Construye la URL JDBC de una base de datos."""
    return f"jdbc:postgresql://db:5432/{database}"


def java_tests(database: str, env: dict[str, str]) -> None:
    """Ejecuta las pruebas del backend mediante Maven."""
    test_env = env | {
        "TEST_DATABASE_URL": database_url(database),
    }

    args = [
        "docker", "run", "--rm",
        "--network", DOCKER_NETWORK,
        "-v", f"{BACKEND_DIR}:/app",
        "-v", "projectops-maven-cache:/root/.m2",
        "-w", "/app",
    ]

    for key in (
        "TEST_DATABASE_URL",
        "DATABASE_PASSWORD",
        "DEMO_PASSWORD",
    ):
        args.extend(["-e", key])

    args.extend([
        MAVEN_IMAGE,
        "mvn", "-B", "verify",
    ])

    run(args, env=test_env)


def start_test_api(
    database: str,
    container: str,
    env: dict[str, str],
) -> None:
    """Inicia una instancia aislada de la API."""
    run(
        [
            "docker", "compose", "run",
            "-d",
            "--name", container,
            "-p", f"127.0.0.1:{API_PORT}:8080",
            "-e", f"DATABASE_URL={database_url(database)}",
            "api",
        ],
        env=env,
    )

    wait_for_api()


def execute_password_tool(
    env: dict[str, str],
    database: str | None = None,
) -> None:
    """Ejecuta la utilidad de gestión de contraseñas."""
    args = [
        "docker", "compose", "run",
        "--rm",
        "--no-deps",
        "--entrypoint", "java",
        "-e", "RESET_USER",
        "-e", "RESET_PASSWORD",
    ]

    if database is not None:
        args.extend([
            "-e",
            f"DATABASE_URL={database_url(database)}",
        ])

    args.extend(["api", *PASSWORD_TOOL])

    run(args, env=env)


def access_tests(database: str, env: dict[str, str]) -> None:
    """Valida el restablecimiento de contraseña y el rol."""
    test_env = env | {
        "RESET_USER": "consulta",
        "RESET_PASSWORD": secrets.token_urlsafe(24),
    }

    execute_password_tool(test_env, database)

    client = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(
            http.cookiejar.CookieJar()
        )
    )

    with client.open(f"{API_URL}/api/csrf", timeout=10) as response:
        token = json.load(response)

    request = urllib.request.Request(
        f"{API_URL}/api/login",
        data=urllib.parse.urlencode({
            "username": test_env["RESET_USER"],
            "password": test_env["RESET_PASSWORD"],
        }).encode("utf-8"),
        headers={
            token["header"]: token["token"],
            "Content-Type": "application/x-www-form-urlencoded",
        },
        method="POST",
    )

    with client.open(request, timeout=10) as response:
        if response.status != 204:
            raise RuntimeError(
                "El inicio de sesión no se ha validado."
            )

    with client.open(
        f"{API_URL}/api/workspace",
        timeout=10,
    ) as response:
        workspace = json.load(response)

    if workspace["me"]["role"] != "VIEWER":
        raise RuntimeError(
            "El usuario no conserva el rol VIEWER."
        )

    print(
        "Restablecimiento verificado: "
        "contraseña válida y rol VIEWER conservado."
    )


def playwright_tests(
    kind: str,
    env: dict[str, str],
) -> None:
    """Ejecuta las pruebas funcionales o visuales del frontend."""
    test_env = env.copy()
    args = ["npx", "playwright", "test"]

    if kind == "visual":
        test_env["VISUAL_QA"] = "1"
        args.extend(["--grep", "revisión visual"])

    run(
        args,
        cwd=FRONTEND_DIR,
        env=test_env,
    )


def cleanup(
    database: str,
    container: str | None,
    env: dict[str, str],
) -> bool:
    """Elimina los recursos temporales de las pruebas."""
    commands = []

    if container is not None:
        commands.append([
            "docker", "rm", "-f", container,
        ])

    commands.append([
        "docker", "compose", "exec", "-T", "db",
        "dropdb",
        "-U", DATABASE_USER,
        "--if-exists",
        "--force",
        database,
    ])

    success = True

    for command in commands:
        try:
            run(
                command,
                env=env,
                stdout=subprocess.DEVNULL,
                timeout=30,
            )
        except (subprocess.SubprocessError, OSError):
            success = False

            print(
                "Advertencia: no se pudo eliminar "
                "un recurso temporal.",
                file=sys.stderr,
            )

    return success


def test(kind: str) -> None:
    """Gestiona el ciclo de vida de una prueba aislada."""
    valid_kinds = {value[0] for value in TEST_TYPES.values()}

    if kind not in valid_kinds:
        raise ValueError(f"Tipo de prueba no reconocido: {kind}")

    env = load_environment()

    identifier = uuid.uuid4().hex[:12]
    database = f"projectops_test_{identifier}"

    container = (
        None if kind == "java"
        else f"projectops-{kind}-{identifier}"
    )

    run(["docker", "compose", "up", "-d", "db"], env=env)
    wait_for_database(env)

    run(
        [
            "docker", "compose", "exec", "-T", "db",
            "createdb",
            "-U", DATABASE_USER,
            database,
        ],
        env=env,
    )

    tests_completed = False

    try:
        if kind == "java":
            java_tests(database, env)
        else:
            start_test_api(database, container, env)

            if kind == "access":
                access_tests(database, env)
            else:
                playwright_tests(kind, env)

        tests_completed = True

    finally:
        cleaned = cleanup(database, container, env)

        if tests_completed and not cleaned:
            raise RuntimeError(
                "Las pruebas finalizaron, pero la limpieza "
                "del entorno no se completó."
            )


def reset_password() -> None:
    """Restablece la contraseña de un usuario existente."""
    username = input("Usuario: ").strip()

    if not username:
        raise ValueError("El usuario no puede estar vacío.")

    password = getpass.getpass(
        "Nueva contraseña (mínimo 12 caracteres): "
    )

    if len(password) < 12 or len(password.encode("utf-8")) > 72:
        raise ValueError(
            "La contraseña requiere al menos "
            "12 caracteres y no más de 72 bytes."
        )

    confirmation = getpass.getpass("Repite la contraseña: ")

    if password != confirmation:
        raise ValueError("Las contraseñas no coinciden.")

    env = load_environment() | {
        "RESET_USER": username,
        "RESET_PASSWORD": password,
    }

    run(["docker", "compose", "up", "-d", "db"], env=env)
    wait_for_database(env)

    execute_password_tool(env)

    run(
        ["docker", "compose", "restart", "api"],
        env=load_environment(),
    )

    print(
        "Contraseña restablecida correctamente. "
        "No se ha almacenado en .env."
    )


def main() -> int:
    """Punto de entrada de la interfaz de línea de comandos."""
    parser = argparse.ArgumentParser(
        description="Herramientas locales de ProjectOps.",
    )

    parser.add_argument(
        "action",
        choices=[
            "init",
            "reset-password",
            *TEST_TYPES.keys(),
        ],
        help="Operación que se desea ejecutar.",
    )

    action = parser.parse_args().action

    try:
        if action == "init":
            credentials()

        elif action == "reset-password":
            reset_password()

        else:
            kind, label = TEST_TYPES[action]

            test(kind)

            print(
                f"Pruebas de {label} "
                "completadas correctamente."
            )
            print(
                "Ejecución individual: "
                f"python3 scripts/local.py {action}"
            )

        return 0

    except KeyboardInterrupt:
        print("\nOperación cancelada.", file=sys.stderr)
        return 130

    except subprocess.CalledProcessError as error:
        print(
            f"Error de ejecución. Código de salida: "
            f"{error.returncode}.",
            file=sys.stderr,
        )
        return 1

    except (OSError, ValueError, RuntimeError,
            KeyError, subprocess.TimeoutExpired) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())

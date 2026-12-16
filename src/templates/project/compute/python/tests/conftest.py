import pytest
from fastapi.testclient import TestClient


def pytest_configure(config):
    """
    This function is called by pytest during startup.
    It programmatically disables the 'anyio' plugin, which
    conflicts with the 'pytest-asyncio' plugin we need.
    """
    config.addinivalue_line("markers", "asyncio: mark a test as being asyncio-driven.")
    if "anyio" in config.pluginmanager.list_name_plugin():
        config.pluginmanager.unregister(name="anyio")


@pytest.fixture
def client():
    """
    This is the master fixture that all tests will use.
    """
    from app.main import app

    with TestClient(app) as c:
        yield c

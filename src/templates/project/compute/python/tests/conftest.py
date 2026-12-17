import base64
import json

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def client():
    """
    This is the master fixture that all tests will use.
    """
    from app.main import app

    with TestClient(app) as c:
        yield c


def make_client_context_header(**overrides) -> str:
    """
    Build a valid x-client-context header value, the way AppLink sends it.

    :param overrides: Top-level context fields to replace.
    :return: The base64-encoded JSON header value.
    """
    context = {
        "version": "1.0",
        "requestId": "00D000000000001-test-request",
        "accessToken": "test-access-token",
        "apiVersion": "62.0",
        "namespace": "",
        "orgId": "00D000000000001",
        "orgDomainUrl": "https://example.my.salesforce.com",
        "userContext": {"userId": "005000000000001", "username": "admin@example.com"},
        **overrides,
    }
    return base64.b64encode(json.dumps(context).encode("utf-8")).decode("ascii")


@pytest.fixture
def client_context_header() -> str:
    """
    A valid x-client-context header value.
    """
    return make_client_context_header()

import pytest
from fastapi import Depends, HTTPException
from starlette.requests import Request


def request_with_headers(headers):
    """
    Build a request carrying the given headers.

    :param headers: Header names and values.
    :return: A Starlette request.
    """
    raw_headers = [
        (name.lower().encode("latin-1"), value.encode("latin-1"))
        for name, value in headers.items()
    ]
    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": "/api/example",
        "raw_path": b"/api/example",
        "query_string": b"",
        "headers": raw_headers,
        "client": ("127.0.0.1", 123),
        "server": ("testserver", 80),
    }
    return Request(scope)


def test_get_health(client):
    """
    Test the /health endpoint.
    """
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_get_invocation_context_parses_a_valid_header(client_context_header):
    """
    A valid x-client-context header is decoded by the real SDK helper.
    """
    from app.main import get_invocation_context

    context = get_invocation_context(
        request_with_headers({"x-client-context": client_context_header})
    )

    assert context.org.id == "00D000000000001"
    assert context.user.id == "005000000000001"
    assert context.user.username == "admin@example.com"


def test_get_invocation_context_rejects_a_missing_header():
    """
    A missing x-client-context header becomes HTTP 400.
    """
    from app.main import get_invocation_context

    with pytest.raises(HTTPException) as caught:
        get_invocation_context(request_with_headers({}))

    assert caught.value.status_code == 400
    assert "x-client-context" in caught.value.detail


def test_get_invocation_context_rejects_a_malformed_header():
    """
    A header that is not valid base64 JSON becomes HTTP 400.
    """
    from app.main import get_invocation_context

    with pytest.raises(HTTPException) as caught:
        get_invocation_context(request_with_headers({"x-client-context": "not base64!"}))

    assert caught.value.status_code == 400


def test_protected_route_requires_a_valid_header(client, client_context_header):
    """
    A route on the protected sub-app answers 400 without the header and 200 with it.
    """
    from app.main import get_invocation_context, sf_app

    @sf_app.get("/whoami")
    def whoami(context=Depends(get_invocation_context)):
        return {"org_id": context.org.id}

    assert client.get("/api/whoami").status_code == 400

    response = client.get("/api/whoami", headers={"x-client-context": client_context_header})
    assert response.status_code == 200
    assert response.json() == {"org_id": "00D000000000001"}

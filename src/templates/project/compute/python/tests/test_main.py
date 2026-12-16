import pytest
from fastapi import HTTPException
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


def test_get_invocation_context_returns_parsed_context(monkeypatch):
    """
    Protected routes receive the context parse_invocation_context returns.
    """
    import heroku_applink as sdk
    from app.main import get_invocation_context

    expected = object()
    monkeypatch.setattr(sdk, "parse_invocation_context", lambda get_header: expected)

    assert get_invocation_context(request_with_headers({})) is expected


def test_get_invocation_context_rejects_invalid_header(monkeypatch):
    """
    A missing or malformed x-client-context header becomes HTTP 400.
    """
    import heroku_applink as sdk
    from app.main import get_invocation_context

    def reject_header(get_header):
        raise sdk.InvalidInboundDataError("The x-client-context header is missing.")

    monkeypatch.setattr(sdk, "parse_invocation_context", reject_header)

    with pytest.raises(HTTPException) as caught:
        get_invocation_context(request_with_headers({}))

    assert caught.value.status_code == 400
    assert caught.value.detail == "The x-client-context header is missing."

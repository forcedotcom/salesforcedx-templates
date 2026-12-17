# <%- appname %>

Compute app scaffolded by `sf template generate project --template compute --compute-language python`,
built on the AppLink Python starter (FastAPI).

## Endpoints

- `GET /` -- welcome endpoint.
- `GET /health` -- health check endpoint.
- `GET /docs` -- interactive Swagger UI generated from `api-spec.yaml`.

When deployed, the AppLink Service Mesh sits in front of the app and answers any request without a valid
`x-client-context` header with 401, so these routes are open only when you run the app locally. Only the mesh's
own health probe, `/healthcheck`, is let through without a header.

Add your own routers (for example in a new `app/routers/` package) and mount them on `sf_app` in
`app/main.py` (see the commented example there) for any endpoint that needs
the invoking Salesforce org. Those routes read an `InvocationAppLinkContext`
from the `x-client-context` header. Mount a public webhook on `app` directly. Add a
matching operation in `api-spec.yaml` for each one that should be published
as an External Service.

Requires Python 3.12 or newer, and `heroku-applink` 2.x.

## Local development

```
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Deploy

```
sf project deploy start --metadata ComputeApp:<%- appname %> --target-org <org>
```

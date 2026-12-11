import pytest
from fastapi.testclient import TestClient

from app import seed, splits
from app.db import init_db, make_engine, make_session_factory
from app.main import create_app


@pytest.fixture(autouse=True)
def _clean_env(monkeypatch):
    for k in ("COMM_BENCH_MODE", "COMM_BENCH_SECRET_KEY", "COMM_BENCH_ALLOWED_HOSTS", "COMM_BENCH_REQUIRED_APPROVALS", "COMM_BENCH_TARGET_REVIEWS", "COMM_BENCH_ADAPTER_URL", "COMM_BENCH_ADAPTER_MODEL"):
        monkeypatch.delenv(k, raising=False)


@pytest.fixture
def factory(tmp_path):
    engine = make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    init_db(engine)
    return make_session_factory(engine)


@pytest.fixture
def db(factory):
    s = factory()
    yield s
    s.close()


@pytest.fixture
def seeded(db):
    """12 SYNTHETIC concepts, SYNTHETIC approvals, split assigned."""
    seed.load_fixtures(db)
    seed.auto_review_synthetic(db)
    splits.make_split(db)
    db.commit()
    return db


@pytest.fixture
def web(tmp_path):
    app = create_app(f"sqlite:///{tmp_path / 'web.db'}")
    client = TestClient(app, follow_redirects=False)
    return client, app.state.session_factory

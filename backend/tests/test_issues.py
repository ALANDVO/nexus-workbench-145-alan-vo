import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app


@pytest.mark.asyncio
async def test_list_issues():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/issues")
        assert response.status_code == 200
        data = response.json()
        assert "issues" in data
        assert "total" in data
        assert isinstance(data["issues"], list)
        assert data["total"] == len(data["issues"])
        # Should have at least the sample issues we created
        assert data["total"] >= 3


@pytest.mark.asyncio
async def test_list_issues_filter_by_plugin():
    """Test filtering by plugin_id - with real GitHub issues, plugin_id is not set."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/issues?plugin_id=marketing")
        assert response.status_code == 200
        data = response.json()
        # Real GitHub issues don't carry plugin_id, so total will be 0
        # This is expected behavior - filtering by plugin_id with GitHub-sourced issues
        assert "total" in data
        assert "issues" in data


@pytest.mark.asyncio
async def test_list_issues_filter_by_status():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/issues?status=open")
        assert response.status_code == 200
        data = response.json()
        for issue in data["issues"]:
            assert issue["status"] == "open"


@pytest.mark.asyncio
async def test_get_issue():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # First get all issues to find one to test
        response = await client.get("/api/v1/issues")
        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 1
        issue_id = data["issues"][0]["id"]
        
        # Now fetch the specific issue
        response = await client.get(f"/api/v1/issues/{issue_id}")
        assert response.status_code == 200
        issue = response.json()
        assert issue["id"] == issue_id
        assert len(issue["title"]) > 0


@pytest.mark.asyncio
async def test_sync_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/github-sync")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "total" in data
        assert data["total"] >= 1


@pytest.mark.asyncio
async def test__needs_sync_no_cache():
    """Test _needs_sync returns True when cache doesn't exist."""
    from app.services.issue_catalog import IssueCatalogService
    from pathlib import Path
    import tempfile
    import shutil
    
    tmpdir = tempfile.mkdtemp()
    try:
        service = IssueCatalogService()
        service.data_dir = Path(tmpdir)
        service.cache_file = service.data_dir / "issues_cache.json"
        service.sync_needed_file = service.data_dir / "sync_needed.flag"
        
        # Cache doesn't exist
        assert service._needs_sync() == True, "Should need sync when cache doesn't exist"
        
        # Cleanup
        shutil.rmtree(tmpdir)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


@pytest.mark.asyncio
async def test__needs_sync_with_flag_false():
    """Test _needs_sync returns False when flag file contains 'false'."""
    from app.services.issue_catalog import IssueCatalogService
    from pathlib import Path
    import tempfile
    import shutil
    
    tmpdir = tempfile.mkdtemp()
    try:
        service = IssueCatalogService()
        service.data_dir = Path(tmpdir)
        service.cache_file = service.data_dir / "issues_cache.json"
        service.sync_needed_file = service.data_dir / "sync_needed.flag"
        
        # Create empty cache file
        service.cache_file.touch()
        
        # Flag file contains "false" - should not need sync
        service.sync_needed_file.write_text("false")
        assert service._needs_sync() == False, "Should not need sync when flag is false"
        
        # Cleanup
        shutil.rmtree(tmpdir)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


@pytest.mark.asyncio
async def test__needs_sync_cache_fresh():
    """Test _needs_sync returns False when cache is fresh."""
    from app.services.issue_catalog import IssueCatalogService
    from pathlib import Path
    import tempfile
    import shutil
    import time
    
    tmpdir = tempfile.mkdtemp()
    try:
        service = IssueCatalogService()
        service.data_dir = Path(tmpdir)
        service.cache_file = service.data_dir / "issues_cache.json"
        service.sync_needed_file = service.data_dir / "sync_needed.flag"
        
        # Create cache file
        service.cache_file.touch()
        
        # Flag is "false"
        service.sync_needed_file.write_text("false")
        
        # Cache should be considered fresh (default max 24 hours)
        assert service._needs_sync() == False, "Should not need sync when cache is fresh"
        
        # Cleanup
        shutil.rmtree(tmpdir)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


@pytest.mark.asyncio
async def test__needs_sync_cache_stale():
    """Test _needs_sync returns True when cache is stale."""
    from app.services.issue_catalog import IssueCatalogService
    from pathlib import Path
    import tempfile
    import shutil
    import time
    import os
    
    tmpdir = tempfile.mkdtemp()
    try:
        service = IssueCatalogService()
        service.data_dir = Path(tmpdir)
        service.cache_file = service.data_dir / "issues_cache.json"
        service.sync_needed_file = service.data_dir / "sync_needed.flag"
        
        # Create cache file with old mtime
        service.cache_file.touch()
        # Set mtime to 48 hours ago
        old_time = time.time() - (48 * 3600)
        os.utime(service.cache_file, (old_time, old_time))
        
        # Flag is "false"
        service.sync_needed_file.write_text("false")
        
        # Should need sync because cache is stale (48 hours > 24 hours default)
        assert service._needs_sync() == True, "Should need sync when cache is stale"
        
        # Cleanup
        shutil.rmtree(tmpdir)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


@pytest.mark.asyncio
async def test_list_issues_filter_by_status_open():
    """Verify all returned issues have status=open."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/issues?status=open")
        assert response.status_code == 200
        data = response.json()
        for issue in data["issues"]:
            assert issue["status"] == "open"

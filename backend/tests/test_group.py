"""API integration tests for household / group routes."""

from __future__ import annotations


def test_create_group(client, auth_header, db):
    response = client.post("/groups", headers=auth_header, json={"name": "Maple House"})

    assert response.status_code == 201
    body = response.json()
    assert body["group_id"] == 2
    assert len(body["invite_code"]) == 6
    assert "Maple House" in body["message"]

    membership = next(
        m for m in db.tables["group_members"] if m["group_id"] == 2 and m["user_id"] == 1
    )
    assert membership["role"] == "owner"


def test_list_groups(client, auth_header):
    response = client.get("/groups", headers=auth_header)

    assert response.status_code == 200
    groups = response.json()
    assert len(groups) == 1
    assert groups[0]["id"] == 1
    assert groups[0]["name"] == "Team Oriole"
    assert groups[0]["role"] == "owner"
    assert groups[0]["member_count"] == 7


def test_join_group(client, auth_header, as_user):
    as_user(8, name="New Member")

    response = client.post("/groups/join", headers=auth_header, json={"invite_code": "ORIOLE"})

    assert response.status_code == 200
    assert response.json()["group_id"] == 1

    members = client.get("/groups/1/members", headers=auth_header)
    assert members.status_code == 200
    assert any(m["id"] == 8 for m in members.json())


def test_join_group_rejects_invalid_code(client, auth_header, as_user):
    as_user(8)

    response = client.post("/groups/join", headers=auth_header, json={"invite_code": "NOPEEE"})

    assert response.status_code == 404
    assert "invalid" in response.json()["detail"].lower()


def test_join_group_rejects_existing_member(client, auth_header):
    response = client.post("/groups/join", headers=auth_header, json={"invite_code": "ORIOLE"})

    assert response.status_code == 400
    assert "already" in response.json()["detail"].lower()


def test_get_invite_code(client, auth_header):
    response = client.get("/groups/get_invite_code", headers=auth_header, params={"group_id": 1})

    assert response.status_code == 200
    assert response.json()["invite_code"] == "ORIOLE"


def test_get_invite_code_rejects_non_member(client, auth_header, as_user):
    as_user(8)

    response = client.get("/groups/get_invite_code", headers=auth_header, params={"group_id": 1})

    assert response.status_code == 403


def test_list_members(client, auth_header):
    response = client.get("/groups/1/members", headers=auth_header)

    assert response.status_code == 200
    members = response.json()
    assert len(members) == 7
    assert members[0]["id"] == 1
    assert members[0]["role"] == "owner"
    assert all(m["role"] in ("owner", "member") for m in members)
    assert sum(1 for m in members if m["role"] == "owner") == 1


def test_leaderboard_week(client, auth_header):
    response = client.get(
        "/groups/1/leaderboard",
        headers=auth_header,
        params={"period": "week"},
    )

    assert response.status_code == 200
    entries = response.json()
    assert len(entries) == 7
    points = [entry["points"] for entry in entries]
    assert points == sorted(points, reverse=True)
    assert entries[0]["id"] == 2  # Nathan Lam has the most week_points in demo seed


def test_leaderboard_month(client, auth_header):
    response = client.get(
        "/groups/1/leaderboard",
        headers=auth_header,
        params={"period": "month"},
    )

    assert response.status_code == 200
    assert response.json()[0]["id"] == 2


def test_remove_member(client, auth_header, db):
    # Chore 3 is in_progress for user 2; removing them should free it.
    response = client.delete("/groups/1/members/2", headers=auth_header)

    assert response.status_code == 204
    assert all(m["user_id"] != 2 for m in db.tables["group_members"] if m["group_id"] == 1)

    chore = next(c for c in db.tables["chores"] if c["id"] == 3)
    assert chore["status"] == "available"
    assert chore["assignee_id"] is None


def test_remove_member_rejects_non_owner(client, auth_header, as_user):
    as_user(2)

    response = client.delete("/groups/1/members/3", headers=auth_header)

    assert response.status_code == 403
    assert "owner" in response.json()["detail"].lower()


def test_remove_member_rejects_self(client, auth_header):
    response = client.delete("/groups/1/members/1", headers=auth_header)

    assert response.status_code == 400
    assert "yourself" in response.json()["detail"].lower()


def test_leave_group(client, auth_header, as_user, db):
    as_user(2)

    response = client.post("/groups/1/leave", headers=auth_header)

    assert response.status_code == 204
    assert all(m["user_id"] != 2 for m in db.tables["group_members"] if m["group_id"] == 1)

    chore = next(c for c in db.tables["chores"] if c["id"] == 3)
    assert chore["status"] == "available"
    assert chore["assignee_id"] is None


def test_leave_group_rejects_owner(client, auth_header):
    response = client.post("/groups/1/leave", headers=auth_header)

    assert response.status_code == 400
    assert "owner" in response.json()["detail"].lower()


def test_create_join_list_flow(client, auth_header, as_user):
    created = client.post("/groups", headers=auth_header, json={"name": "Oak House"})
    assert created.status_code == 201
    invite = created.json()["invite_code"]
    group_id = created.json()["group_id"]

    as_user(8, name="Guest")
    joined = client.post("/groups/join", headers=auth_header, json={"invite_code": invite})
    assert joined.status_code == 200
    assert joined.json()["group_id"] == group_id

    groups = client.get("/groups", headers=auth_header)
    assert groups.status_code == 200
    match = next(g for g in groups.json() if g["id"] == group_id)
    assert match["role"] == "member"
    assert match["member_count"] == 2

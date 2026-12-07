import os

import pytest
from system_tests.models import Category, DocPosition

from system_tests.sys_test_util import (
    TESTDATA_DIR,
    dataclass_to_dict,
    dedent,
    normalize_result,
    request_parse,
)


@pytest.mark.parametrize(
    "content,expected_match",
    [
        ("[] foobar", "new"),
        ("[p] foobar", "in_progress"),
        ("[w] foobar", "waiting"),
        ("[x] foobar", "done"),
        ("[ x] foobar", "done"),
        ("[x ] foobar", "done"),
        ("[   x ] foobar", "done"),
        ("[\tx ] foobar", "done"),
        ("[ ] foobar", "new"),
        ("[ \t] foobar", "new"),
        ("[xp] foobar", None),
        ("[x foobar", None),
        ("x] foobar", None),
        ("x foobar", None),
    ],
)
def test_parse_mark(content, expected_match):
    # When
    result = request_parse(content)
    moments = result["moments"]
    moment = moments[0] if moments else None

    # Then
    if expected_match is None:
        assert moment is None, f"Should be None, got: {moment}"
    else:
        assert moment["work_state"] == expected_match


@pytest.mark.parametrize(
    "content,expected_category",
    [
        (
            """\
            ------------------
             a cat
            ------------------
            """,
            Category(name="a cat", doc_pos=DocPosition(1, 19, 6)),
        ),
        (
            """\
            ------------------
             a cat [blue]
            ------------------
            """,
            Category(name="a cat", color="blue", doc_pos=DocPosition(1, 19, 13)),
        ),
        (
            """\
            ------------------
             a cat!!
            ------------------
            """,
            Category(name="a cat", priority=2, doc_pos=DocPosition(1, 19, 8)),
        ),
        (
            """\
            ------------------
             a cat! [red]
            ------------------
            """,
            Category(
                name="a cat", priority=1, color="red", doc_pos=DocPosition(1, 19, 13)
            ),
        ),
    ],
)
def test_parse_category(content, expected_category):
    # When
    result = request_parse(dedent(content))
    print(result)
    category = result["categories"][0]

    # Then
    assert category == dataclass_to_dict(expected_category)


def test_parse_file_ref_regular():
    # When
    result = request_parse("[] foobar @my_ref.txt")
    moments = result["moments"]
    moment = moments[0] if moments else None

    # Then
    assert moment["name"] == "foobar"
    assert moment["fileReferences"][0]["filename"] == "my_ref.txt"


def test_parse_file_ref_with_date_and_prio():
    # When
    result = request_parse("[] foobar @my_ref.txt! (24.12.26)")
    moments = result["moments"]
    moment = moments[0] if moments else None

    # Then
    assert moment["name"] == "foobar"
    assert "start" in moment
    assert "end" in moment
    assert moment["priority"] == 1
    assert moment["fileReferences"][0]["filename"] == "my_ref.txt"


@pytest.mark.parametrize(
    "content",
    [
        ("[] foobar"),
        ("[] foo @middle.txt bar"),
        ("[] foobar @other_ext.mp4"),
        ("[] foobar @randomtext"),
    ],
)
def test_parse_file_ref_no_match(content):
    # When
    result = request_parse(content)
    moments = result["moments"]
    moment = moments[0] if moments else None

    # Then
    assert len(moment["fileReferences"]) == 0


@pytest.mark.golden_test("testdata/parse.golden.yml")
def test_full_parse(golden):
    # Given
    with open(
        os.path.join(TESTDATA_DIR, golden["input"]["todo_file"]), "r", encoding="utf8"
    ) as file:
        todo = file.read()

    # When
    data = request_parse(todo)

    # Then
    assert normalize_result(data) == golden.out["output"]


@pytest.mark.golden_test("testdata/resolve_file_refs.golden.yml")
def test_resolve_file_refs(golden):
    # Given
    with open(
        os.path.join(TESTDATA_DIR, golden["input"]["todo_file"]), "r", encoding="utf8"
    ) as file:
        todo = file.read()

    # When
    data = request_parse(todo, resolve_file_references=True)

    # Then
    assert normalize_result(data) == golden.out["output"]

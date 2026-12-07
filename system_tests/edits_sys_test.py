from system_tests.sys_test_util import (
    request_clean,
    request_move_to_file_reference,
    request_trash,
)

TEST_INPUT = """\
[] foo
[x] bar
    some commet
    [] bar1
    [] bar2
[] gib
    [x] ja
[x] haba
    comments1
    comments2
    comments3
[] yo
"""


def test_clean(test_app_todo_dir):
    # Given

    todo_file = test_app_todo_dir / "todo.txt"
    with open(todo_file, "w", encoding="utf8") as file:
        file.write(TEST_INPUT)

    # When
    request_clean()

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()

    # Then
    assert updated_content == """\
[] foo
[] gib
    [x] ja
[] yo
[x] bar
    some commet
    [] bar1
    [] bar2
[x] haba
    comments1
    comments2
    comments3
"""


def test_trash(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    trash_file = test_app_todo_dir / "todo-trash.txt"

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(TEST_INPUT)

    # When
    request_trash()

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(trash_file, "r", encoding="utf8") as file:
        trash_content = file.read()

    # Then
    assert updated_content == """\
[] foo
[] gib
    [x] ja
[] yo
"""
    assert trash_content == """\
------------------
  Trash from 05.06.2022 00:00:00
------------------
[x] bar
    some commet
    [] bar1
    [] bar2
[x] haba
    comments1
    comments2
    comments3
"""


def test_move_to_file_reference(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    file_ref_file = test_app_todo_dir / "todo-ref.txt"
    test_input = """\
[] foobar
[x] abc def! (14.12.26 - 24.12.26)
    some comments
    [] sub todo
        sub comments
        [] sub sub todo
    further top comments
    haha
[] other todo
    comments
"""

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(test_input)

    # When
    request_move_to_file_reference(1)

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(file_ref_file, "r", encoding="utf8") as file:
        file_ref_content = file.read()

    # Then
    assert updated_content == """\
[] foobar
[x] abc def @todo-ref.txt! (14.12.26 - 24.12.26)
[] other todo
    comments
"""

    assert file_ref_content == """\
some comments
[] sub todo
    sub comments
    [] sub sub todo
further top comments
haha
"""


def test_move_to_file_reference_with_empty_lines(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    file_ref_file = test_app_todo_dir / "todo-ref.txt"
    test_input = """\
[] foobar
[x] abc def! (14.12.26 - 24.12.26)
    some comments
    [] sub todo
        sub comments
        [] sub sub todo
    further top comments
    haha






[] other todo
    comments
"""

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(test_input)

    # When
    request_move_to_file_reference(1)

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(file_ref_file, "r", encoding="utf8") as file:
        file_ref_content = file.read()

    # Then
    assert updated_content == """\
[] foobar
[x] abc def @todo-ref.txt! (14.12.26 - 24.12.26)
[] other todo
    comments
"""

    assert file_ref_content == """\
some comments
[] sub todo
    sub comments
    [] sub sub todo
further top comments
haha

"""


def test_move_to_file_reference_at_and_of_file(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    file_ref_file = test_app_todo_dir / "todo-ref.txt"
    test_input = """\
[] foobar
[] other todo
    comments
[x] abc def! (14.12.26 - 24.12.26)
    some comments
    [] sub todo
        sub comments
        [] sub sub todo
    further top comments
    haha
"""

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(test_input)

    # When
    request_move_to_file_reference(3)

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(file_ref_file, "r", encoding="utf8") as file:
        file_ref_content = file.read()

    # Then
    assert updated_content == """\
[] foobar
[] other todo
    comments
[x] abc def @todo-ref.txt! (14.12.26 - 24.12.26)
"""

    assert file_ref_content == """\
some comments
[] sub todo
    sub comments
    [] sub sub todo
further top comments
haha
"""


def test_move_to_file_reference_no_subcontent(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    file_ref_file = test_app_todo_dir / "todo-ref.txt"
    test_input = """\
[] foobar
[x] abc def! (14.12.26 - 24.12.26)
[] other todo
    comments
"""

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(test_input)

    # When
    request_move_to_file_reference(1)

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(file_ref_file, "r", encoding="utf8") as file:
        file_ref_content = file.read()

    # Then
    assert updated_content == """\
[] foobar
[x] abc def @todo-ref.txt! (14.12.26 - 24.12.26)
[] other todo
    comments
"""

    assert file_ref_content == ""


def test_move_to_file_reference_at_end_of_file_with_no_subcontent(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    file_ref_file = test_app_todo_dir / "todo-ref.txt"
    test_input = """\
[] foobar
[] other todo
    comments
[x] abc def! (14.12.26 - 24.12.26)
"""

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(test_input)

    # When
    request_move_to_file_reference(3)

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(file_ref_file, "r", encoding="utf8") as file:
        file_ref_content = file.read()

    # Then
    assert updated_content == """\
[] foobar
[] other todo
    comments
[x] abc def @todo-ref.txt! (14.12.26 - 24.12.26)
"""

    assert file_ref_content == ""


def test_move_to_file_reference_no_top_moment_at_line_num(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    file_ref_file = test_app_todo_dir / "todo-ref.txt"
    test_input = """\
[] foobar
[x] abc def! (14.12.26 - 24.12.26)
    some comments
    [] sub todo
        sub comments
        [] sub sub todo
    further top comments
    haha
[] other todo
    comments
"""

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(test_input)

    # When
    request_move_to_file_reference(3)

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(file_ref_file, "r", encoding="utf8") as file:
        file_ref_content = file.read()

    # Then
    assert updated_content == """\
[] foobar
[x] abc def! (14.12.26 - 24.12.26)
    some comments
    [] sub todo
        sub comments
        [] sub sub todo
    further top comments
    haha
[] other todo
    comments
"""

    assert file_ref_content == ""


def test_move_to_file_reference_already_has_ref(test_app_todo_dir):
    # Given
    todo_file = test_app_todo_dir / "todo.txt"
    file_ref_file = test_app_todo_dir / "todo-ref.txt"
    test_input = """\
[] foobar
[x] abc def @existing-ref.txt! (14.12.26 - 24.12.26)
    some comments
    [] sub todo
        sub comments
        [] sub sub todo
    further top comments
    haha
[] other todo
    comments
"""

    with open(todo_file, "w", encoding="utf8") as file:
        file.write(test_input)

    # When
    request_move_to_file_reference(3)

    with open(todo_file, "r", encoding="utf8") as file:
        updated_content = file.read()
    with open(file_ref_file, "r", encoding="utf8") as file:
        file_ref_content = file.read()

    # Then
    assert updated_content == """\
[] foobar
[x] abc def @existing-ref.txt! (14.12.26 - 24.12.26)
    some comments
    [] sub todo
        sub comments
        [] sub sub todo
    further top comments
    haha
[] other todo
    comments
"""

    assert file_ref_content == ""

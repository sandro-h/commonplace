# commonplace

[![CI](https://github.com/sandro-h/commonplace/actions/workflows/ci.yml/badge.svg)](https://github.com/sandro-h/commonplace/actions/workflows/ci.yml)

VSCode extension for text-based TODO lists and notes.

**Work in progress and primarily used as a personal extension.**

## Features

* Simple, human-readable text format
* Hierarchical todos, recurring todos, priorities, date ranges, due dates
* Arbitrary comments under todos allow to keep a work log for each todo. E.g. copy-pasting shell commands used to complete a todo.
* Format highlighting
* Outline of todos
* Preview panel with overview of upcoming todos and kanban-ish new/waiting/in progress board.
* `Clean Done Todos (commonplace.clean)` and `Trash Done Todos (commonplace.trash)` commands to `clean` and `trash` done todos. `clean` moves them to end of file, `trash` moves them to `todo-trash.txt`.
* `Move to separate file (commonplace.moveToFileReference)` command to move the **content** of the todo at cursor to a separate file and add a file reference to it.
* `Copy Without Indentation (commonplace.copy)` command to copy a todo comment without the indentation.
* `Search Todos (commonplace.search)` command to quickly search through todos.
Only works for top-level todos.
* Create links for ticket keys (e.g. JIRA).

![VSCode syntax highlighting and preview panel](images/format_preview.png "VSCode syntax highlighting and preview panel")

## Limitations

* Limited support for time-of-day. Almost all features ignore time-of-day, the core granularity is days. Time of day is just an information for the user.
* No built-in device syncing (but todo.txt file can be synced with standard file sharing services, e.g. Dropbox)
* No mobile app (though you can view & edit the todo.txt in a mobile text editor)

## Text syntax

### Category

![category](images/category.png)

With HTML color (to differentiate calendar entries):

![category](images/colored_category.png)

### Todo

![category](images/todo.png)

Hierarchical todos:

![category](images/hierarchical.png)

Work states:

![category](images/workstates.png)

Comments:

![category](images/comments.png)

On a specific day:

![category](images/specific_day.png)

At a specific date and time:

![category](images/specific_day_time.png)

Time range:

![category](images/time%20range.png)

Recurring:

![category](images/recurring.png)

Important:

![category](images/important.png)

File references:

![file_references](images/file_references.png)

## Development

Building:

```shell
make dependencies
make core
make vscode-extension
```

Unit testing and linting:

```shell
make test
make lint
```

System testing:

```shell
make start-test-server
make system-test
```

Start vscode extension:
1. Build extension

    ```shell
    make vscode-extension
    ```

2. Press `F5` to launch

### Development notes

#### Testing approach

Where possible, use system tests against the REST API of the running app. Rationale: this makes the test portable against other implementations.

#### @commonplace/lib dependencies

We declare date-fns as a *dev* dependency because we explicitly allowed webpack to bundle it with our code (instead of excluding
it as an external). We do this because we can profit from tree  shaking so that we don't need to depend on the full date-fns
library when using the commonplace library.

#### Upgrading npm packages

```
npx npm-check-updates -u -w
```

`min-release-age` in `.npmrc` ensures we let new versions stew a bit.
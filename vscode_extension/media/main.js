/* eslint-disable */
// This script will be run within the webview itself
// It cannot access the main VS Code APIs directly.
(function () {
    // @ts-ignore
    const vscode = acquireVsCodeApi();

    let calEvents = [];
    function calendarEvents(start, end, timezone, callback) {
        callback(calEvents);
    }

    $('#calendar').fullCalendar({
        header: {
            left: '',
            center: '',
            right: ''
        },
        defaultView: 'basicWeek',
        events: calendarEvents,
        firstDay: 1,
        height: 150
    });

    $('#refresh-btn').click(() => refresh());

    // Handle messages sent from the extension to the webview
    window.addEventListener('message', event => {
        const message = event.data; // The json data that the extension sent
        console.log('', message.preview.calendar)
        switch (message.command) {
            case 'update':
                $('#due-today').empty().append(createInstanceList(message.preview.today, 'due-today'));
                $('#due-week').empty().append(createInstanceList(message.preview.week, 'due-week', true));
                $('#overdue').empty().append(createInstanceList(message.preview.overdue, 'overdue', true));
                $('#overview').empty().append(createOverviewBoard(message.preview.overview));
                calEvents = message.preview.calendar;
                $('#calendar').fullCalendar('refetchEvents');
                break;
        }
    });

    function createInstanceList(instances, listEleClassName, showEndDate) {
        return instances.map(m => {
            let text = m.name;
            if (showEndDate) {
                text += ` (${formatDate(m.end)})`;
            }
            return createMomentCell(text, m.originFile, m.originDocPos.lineNum).addClass(listEleClassName);
        });
    }

    function createOverviewBoard(overview) {
        return overview.categories.map(createOverviewLane);
    }

    function createOverviewLane(cat) {
        const div = $('<div class="kanban-lane" />');
        if (cat.name !== '_none') {
            div.append($('<h3/>').text(cat.name));
        }
        const cols = {
            'new': {
                title: 'New',
                ele: $('<td/>')
            },
            'waiting': {
                title: 'Waiting',
                ele: $('<td/>')
            },
            'inProgress': {
                title: 'In Progress',
                ele: $('<td/>')
            }
        };

        const header = $('<tr/>').append($.map(cols, c => $('<th>').text(c.title)));

        cat.moments.forEach(m => {
            const col = cols[m.workState];
            col.ele.append(createMomentCell(m.name, m.originFile, m.docPos.lineNum));
        });
        const body = $('<tr/>').append($.map(cols, c => c.ele));

        const table = $('<table class="kanban-table"></table>')
            .append(header)
            .append(body);
        return div.append(table);
    }

    function createMomentCell(text, file, line) {
        return $('<div class="moment-cell"/>')
            .prop('title', text)
            .text(text)
            .click(() => jumpToLine(file, line));
    }

    function formatDate(dtString) {
        return new Date(dtString).toLocaleDateString();
    }

    function jumpToLine(file, line) {
        vscode.postMessage({ command: 'jumpToLine', file: file, line: line });
    }

    function refresh() {
        vscode.postMessage({ command: 'refresh' });
    }
}());

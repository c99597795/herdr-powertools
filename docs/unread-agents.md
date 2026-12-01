# Mark Agents Unread

Marks an idle agent as unread: it goes back under Done, with the done dot, as a reminder to look at it later.

![The Agents list grouped by Needs you, Done, Working and Idle, before and after an idle agent is marked unread](images/unread-agents.webp)

*The Agents list before and after: the idle agent marked unread goes under Done. The names in the pictures are made up.*

- **Mark as unread:** click the empty ring at the end of an idle agent's row, or right-click the row.
- **Mark as read:** click the same spot again, or right-click the row. It also happens by itself: when you open the agent again after having been somewhere else, and when the agent starts working.

- Hover over a row or right-click it to pin or unpin an agent. Close is available in both places for unpinned idle agents with no unread mark. Closing the pane ends its terminal.

Marking the agent you are looking at keeps it marked until you leave and come back. The mark lives in the list only: the tab bar and the spaces sidebar still show the agent as idle.

**Hide the whole list:** click the **Agents** title to fold the section down to its title row and give the Spaces list the room. Folded, the title still shows how many agents there are and the most urgent one's state. Click it again to unfold it. Herdr remembers the choice. The same toggle is **Show / Hide Agents List** in the command palette (`mark-agents-unread.toggle-agents`).

One command can be bound in `keys.json`: `mark-agents-unread.toggle` marks the agent you are looking at, or clears its mark. It is also in the command palette.

**Jump to an agent:** Cmd+Alt+1 to Cmd+Alt+9 go to the first to ninth agent, in the order the list draws them.

---

[Back to the README](../README.md)

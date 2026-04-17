# Bug Report

## 1. Pagination Offset Miscalculation

- **Expected Behavior**: When listing paginated tasks, `page=1` should return the first set of items (indices 0 to `limit - 1`).
- **Actual Behavior**: The offset formula skips the first page because it uses `const offset = page * limit;`. For `page=1` and `limit=10`, it skips the first 10 items.
- **How I discovered it**: Through code inspection in `src/services/taskService.js` under the `getPaginated` function.
- **What a fix would look like**: Update the offset calculation to be 0-indexed for the page: `const offset = (page - 1) * limit;`.

## 2. Priority Override on Completion

- **Expected Behavior**: Marking a task as complete using `PATCH /tasks/:id/complete` should only change its completion-related fields (`status` and `completedAt`).
- **Actual Behavior**: The endpoint also resets the `priority` to `'medium'`, overriding whatever it was set to initially (even if it was `'high'` or `'low'`).
- **How I discovered it**: Through code inspection in `src/services/taskService.js` under the `completeTask` function.
- **What a fix would look like**: Remove `priority: 'medium'` from the `updated` object construction in `completeTask`.

## 3. Substring matching in Status Filter

- **Expected Behavior**: Filtering `GET /tasks?status=in` should return only tasks whose status is exactly `'in'` (which should arguably be nothing, given the enum values).
- **Actual Behavior**: It returns tasks with the `'in_progress'` status because `tasks.filter((t) => t.status.includes(status))` evaluates `in_progress.includes('in')` as true.
- **How I discovered it**: Through code inspection in `src/services/taskService.js` under the `getByStatus` function.
- **What a fix would look like**: Use strict equality `t.status === status` to filter by exact status match.

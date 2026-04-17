const taskService = require('../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create and findById', () => {
    it('should create a task with default values and find it by ID', () => {
      const task = taskService.create({ title: 'Test Task' });
      expect(task).toHaveProperty('id');
      expect(task.title).toBe('Test Task');
      expect(task.description).toBe('');
      expect(task.status).toBe('todo');
      expect(task.priority).toBe('medium');
      expect(task.dueDate).toBeNull();
      expect(task.completedAt).toBeNull();

      const found = taskService.findById(task.id);
      expect(found).toEqual(task);
    });

    it('should create a task with provided values', () => {
      const task = taskService.create({
        title: 'Test Task 2',
        description: 'desc',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2026-12-31T00:00:00Z',
      });
      expect(task.description).toBe('desc');
      expect(task.status).toBe('in_progress');
      expect(task.priority).toBe('high');
      expect(task.dueDate).toBe('2026-12-31T00:00:00Z');
    });
  });

  describe('getAll', () => {
    it('should return all tasks', () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });
      const tasks = taskService.getAll();
      expect(tasks.length).toBe(2);
    });
  });

  describe('getByStatus', () => {
    it('should return tasks with the exact status', () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'in_progress' });
      taskService.create({ title: 'Task 3', status: 'in_progress' });
      
      const inProgress = taskService.getByStatus('in_progress');
      expect(inProgress.length).toBe(2);

      const inTasks = taskService.getByStatus('in');
      expect(inTasks.length).toBe(0);
    });
  });

  describe('getPaginated', () => {
    it('should return paginated tasks correctly (1-indexed pages)', () => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }

      const page1 = taskService.getPaginated(1, 10);
      expect(page1.length).toBe(10);
      expect(page1[0].title).toBe('Task 1');
      expect(page1[9].title).toBe('Task 10');

      const page2 = taskService.getPaginated(2, 10);
      expect(page2.length).toBe(5);
      expect(page2[0].title).toBe('Task 11');
      expect(page2[4].title).toBe('Task 15');
    });
  });

  describe('getStats', () => {
    it('should return accurate counts based on task statuses and overdues', () => {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1);

      taskService.create({ title: 'T1', status: 'todo', dueDate: pastDate.toISOString() });
      taskService.create({ title: 'T2', status: 'todo' });
      taskService.create({ title: 'T3', status: 'in_progress', dueDate: pastDate.toISOString() });
      taskService.create({ title: 'T4', status: 'done', dueDate: pastDate.toISOString() });

      const stats = taskService.getStats();
      expect(stats.todo).toBe(2);
      expect(stats.in_progress).toBe(1);
      expect(stats.done).toBe(1);
      expect(stats.overdue).toBe(2); // T1 and T3 are overdue. T4 is done, so it's not overdue.
    });

    it('should handle tasks with unknown statuses safely without crashing', () => {
      // Added to ensure 100% coverage of edge cases.
      taskService.create({ title: 'T5' });
      // manually alter it to bypass validation
      taskService.getAll()[0].status = 'unknown_status';
      
      const stats = taskService.getStats();
      expect(stats.todo).toBe(0); // Because it's unknown
      expect(stats.overdue).toBe(0);
    });
  });

  describe('update', () => {
    it('should update task fields', () => {
      const task = taskService.create({ title: 'To update' });
      const updated = taskService.update(task.id, { title: 'Updated Title', priority: 'high' });
      expect(updated.title).toBe('Updated Title');
      expect(updated.priority).toBe('high');

      const found = taskService.findById(task.id);
      expect(found.title).toBe('Updated Title');
    });

    it('should return null if task does not exist', () => {
      const updated = taskService.update('nonexistent-id', { title: 'No' });
      expect(updated).toBeNull();
    });
  });

  describe('remove', () => {
    it('should remove an existing task', () => {
      const task = taskService.create({ title: 'To remove' });
      const success = taskService.remove(task.id);
      expect(success).toBe(true);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    it('should return false if task does not exist', () => {
      const success = taskService.remove('nonexistent-id');
      expect(success).toBe(false);
    });
  });

  describe('completeTask', () => {
    it('should mark task as done and set completedAt without changing priority', () => {
      const task = taskService.create({ title: 'To complete', priority: 'high' });
      const updated = taskService.completeTask(task.id);
      
      expect(updated.status).toBe('done');
      expect(updated.completedAt).not.toBeNull();
      expect(updated.priority).toBe('high');
    });

    it('should return null if task does not exist', () => {
      const updated = taskService.completeTask('nonexistent-id');
      expect(updated).toBeNull();
    });
  });

  describe('assignTask', () => {
    it('should assign a user to the task', () => {
      const task = taskService.create({ title: 'To build' });
      const updated = taskService.assignTask(task.id, 'John Doe');
      expect(updated.assignee).toBe('John Doe');
    });

    it('should return null if task does not exist', () => {
      const updated = taskService.assignTask('nonexistent-id', 'John Doe');
      expect(updated).toBeNull();
    });
  });
});

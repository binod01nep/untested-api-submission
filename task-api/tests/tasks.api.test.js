const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

describe('Tasks API Endpoints', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('POST /tasks', () => {
    it('should create a new task successfully', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'Test API Task', priority: 'high' });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('Test API Task');
      expect(response.body.priority).toBe('high');
    });

    it('should fail with 400 if title is missing', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ priority: 'high' });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/title is required/);
    });
    
    it('should fail with 400 if status is invalid', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'Title', status: 'invalid_status' });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/status must be one of/);
    });

    it('should fail with 400 if priority is invalid', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'Title', priority: 'invalid_priority' });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/priority must be one of/);
    });

    it('should fail with 400 if dueDate is invalid ISO string', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'Title', dueDate: 'invalid-date' });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/valid ISO date string/);
    });
  });

  describe('GET /tasks', () => {
    it('should return all tasks', async () => {
      taskService.create({ title: 'Task 1' });
      taskService.create({ title: 'Task 2' });

      const response = await request(app).get('/tasks');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(2);
    });

    it('should filter by status', async () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'done' });

      const response = await request(app).get('/tasks?status=done');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(1);
      expect(response.body[0].title).toBe('Task 2');
    });

    it('should paginate tasks', async () => {
      for (let i = 1; i <= 15; i++) {
        taskService.create({ title: `Task ${i}` });
      }

      const response = await request(app).get('/tasks?page=2&limit=5');
      expect(response.status).toBe(200);
      expect(response.body.length).toBe(5);
      expect(response.body[0].title).toBe('Task 6');
    });
  });

  describe('GET /tasks/stats', () => {
    it('should return task statistics', async () => {
      taskService.create({ title: 'Task 1', status: 'todo' });
      taskService.create({ title: 'Task 2', status: 'in_progress' });

      const response = await request(app).get('/tasks/stats');
      expect(response.status).toBe(200);
      expect(response.body.todo).toBe(1);
      expect(response.body.in_progress).toBe(1);
      expect(response.body.done).toBe(0);
      expect(response.body.overdue).toBe(0);
    });
  });

  describe('PUT /tasks/:id', () => {
    it('should update an existing task', async () => {
      const task = taskService.create({ title: 'Task' });

      const response = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: 'Updated Task', status: 'in_progress' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated Task');
      expect(response.body.status).toBe('in_progress');
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app)
        .put('/tasks/nonexistent')
        .send({ title: 'Updated Task' });

      expect(response.status).toBe(404);
    });

    it('should return 400 for invalid update fields', async () => {
      const task = taskService.create({ title: 'Task' });
      const response = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: '' }); // empty string

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/non-empty string/);
    });

    it('should return 400 for invalid status, priority, and date on update', async () => {
      // Added to ensure 100% coverage of validation edge cases.
      const task = taskService.create({ title: 'Task' });
      
      let res = await request(app).put(`/tasks/${task.id}`).send({ status: 'invalid_status' });
      expect(res.status).toBe(400);

      res = await request(app).put(`/tasks/${task.id}`).send({ priority: 'invalid_priority' });
      expect(res.status).toBe(400);

      res = await request(app).put(`/tasks/${task.id}`).send({ dueDate: 'invalid_date' });
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('should delete an existing task', async () => {
      const task = taskService.create({ title: 'Task' });
      
      const response = await request(app).delete(`/tasks/${task.id}`);
      expect(response.status).toBe(204);

      const fetchRes = await request(app).get('/tasks');
      expect(fetchRes.body.length).toBe(0);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app).delete('/tasks/nonexistent');
      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    it('should mark a task as complete', async () => {
      const task = taskService.create({ title: 'Task' });
      
      const response = await request(app).patch(`/tasks/${task.id}/complete`);
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('done');
      expect(response.body.completedAt).not.toBeNull();
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app).patch('/tasks/nonexistent/complete');
      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    it('should assign a user to a task', async () => {
      const task = taskService.create({ title: 'Task' });
      
      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'Alice' });

      expect(response.status).toBe(200);
      expect(response.body.assignee).toBe('Alice');
    });

    it('should trim assignee name', async () => {
      const task = taskService.create({ title: 'Task' });
      
      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: '   Bob   ' });

      expect(response.status).toBe(200);
      expect(response.body.assignee).toBe('Bob');
    });

    it('should return 400 for invalid assignee', async () => {
      const task = taskService.create({ title: 'Task' });
      
      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: '   ' });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/assignee must be a non-empty string/);
    });

    it('should return 404 for non-existent task', async () => {
      const response = await request(app)
        .patch('/tasks/nonexistent/assign')
        .send({ assignee: 'Alice' });

      expect(response.status).toBe(404);
    });
  });

  describe('Global Error Handling', () => {
    it('should return 500 and catch unhandled errors', async () => {
      // Added to ensure 100% coverage of error branches
      jest.spyOn(taskService, 'getAll').mockImplementationOnce(() => {
        throw new Error('Simulated 500 error');
      });

      // Temporarily mock console.error to avoid test output noise
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      const response = await request(app).get('/tasks');
      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Internal server error');

      consoleSpy.mockRestore();
    });
  });
});

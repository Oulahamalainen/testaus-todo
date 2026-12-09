import { describe, expect, it, vi } from 'vitest';
import {
  createTask,
  escapeHtml,
  generateId,
  loadTasks,
  saveTasks,
  sortTasks,
  statusLabel,
  toggleTaskCompletion,
  updateTask,
} from '../public/taskStore.js';

describe('Unit tests', () => {
  it('UT-TODO-001: copies fields and sets default completion and timestamps', () => {
    const payload = {
      topic: 'Test task',
      priority: 'high',
      status: 'todo',
      description: 'Task description',
    };
    const now = 1_700_000_000_000;

    const task = createTask(payload, now);

    expect(task).toMatchObject({
      ...payload,
      completed: false,
      createdAt: now,
      updatedAt: now,
    });
    expect(task.id).toMatch(/^t_/);
  });
  it('UT-TODO-002: creates a completed task when status is done', () => {
    const payload = {
      topic: 'Finished task',
      priority: 'medium',
      status: 'done',
      description: 'Completed task description',
    };

    const task = createTask(payload, 1_700_000_000_000);

    expect(task.completed).toBe(true);
  });
  it('UT-TODO-003: generates unique IDs across 100 consecutive calls', () => {
    const ids = Array.from({ length: 100 }, () => generateId());

    expect(new Set(ids).size).toBe(100);
  });
  it('UT-TODO-004: updates task fields and updatedAt without mutating original', () => {
    const existingTask = {
      id: 't_existing',
      topic: 'Old topic',
      priority: 'low',
      status: 'todo',
      description: 'Old description',
      completed: false,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
    };
    const originalTask = { ...existingTask };
    const payload = {
      topic: 'Updated topic',
      priority: 'high',
      status: 'in-progress',
      description: 'Updated description',
    };
    const now = 1_700_000_100_000;

    const updatedTask = updateTask(existingTask, payload, now);

    expect(updatedTask).toMatchObject({
      ...payload,
      id: existingTask.id,
      createdAt: existingTask.createdAt,
      updatedAt: now,
    });
    expect(existingTask).toEqual(originalTask);
  });
  it('UT-TODO-005: marks the task completed when status changes to done', () => {
    const existingTask = {
      id: 't_existing',
      topic: 'Task',
      priority: 'medium',
      status: 'todo',
      description: 'Task description',
      completed: false,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
    };
    const payload = {
      topic: 'Task',
      priority: 'medium',
      status: 'done',
      description: 'Task description',
    };

    const updatedTask = updateTask(existingTask, payload, 1_700_000_100_000);

    expect(updatedTask.completed).toBe(true);
  });
  it('UT-TODO-006: clears completion when status changes from done to in-progress', () => {
    const existingTask = {
      id: 't_completed',
      topic: 'Completed task',
      priority: 'medium',
      status: 'done',
      description: 'Task description',
      completed: true,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
    };
    const payload = {
      topic: 'Completed task',
      priority: 'medium',
      status: 'in-progress',
      description: 'Task description',
    };

    const updatedTask = updateTask(existingTask, payload, 1_700_000_100_000);

    expect(updatedTask.status).toBe('in-progress');
    expect(updatedTask.completed).toBe(false);
  });
  it('UT-TODO-007: completes an unfinished task and updates its timestamp', () => {
    const task = {
      id: 't_unfinished',
      topic: 'Unfinished task',
      priority: 'medium',
      status: 'todo',
      description: 'Task description',
      completed: false,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
    };
    const now = 1_700_000_100_000;

    const completedTask = toggleTaskCompletion(task, now);

    expect(completedTask).toMatchObject({
      completed: true,
      status: 'done',
      updatedAt: now,
    });
  });
  it('UT-TODO-008: undo resets a done task to todo and incomplete', () => {
    const task = {
      id: 't_completed',
      topic: 'Completed task',
      priority: 'medium',
      status: 'done',
      description: 'Task description',
      completed: true,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
    };

    const undoneTask = toggleTaskCompletion(task, 1_700_000_100_000);

    expect(undoneTask.status).toBe('todo');
    expect(undoneTask.completed).toBe(false);
  });
  it('UT-TODO-009: undo preserves statuses other than done', () => {
    const task = {
      id: 't_blocked',
      topic: 'Blocked task',
      priority: 'medium',
      status: 'blocked',
      description: 'Task description',
      completed: true,
      createdAt: 1_700_000_000_000,
      updatedAt: 1_700_000_000_000,
    };

    const undoneTask = toggleTaskCompletion(task, 1_700_000_100_000);

    expect(undoneTask.completed).toBe(false);
    expect(undoneTask.status).toBe('blocked');
  });
  it('UT-TODO-010: sorts unfinished tasks before completed tasks', () => {
    const tasks = [
      {
        id: 't_completed',
        priority: 'high',
        completed: true,
        createdAt: 1_700_000_100_000,
      },
      {
        id: 't_unfinished',
        priority: 'low',
        completed: false,
        createdAt: 1_700_000_000_000,
      },
    ];

    const sortedTasks = sortTasks(tasks);

    expect(sortedTasks.map((task) => task.id)).toEqual([
      't_unfinished',
      't_completed',
    ]);
  });
  it('UT-TODO-011: sorts tasks by high, medium, then low priority', () => {
    const tasks = [
      {
        id: 't_low',
        priority: 'low',
        completed: false,
        createdAt: 1_700_000_000_000,
      },
      {
        id: 't_medium',
        priority: 'medium',
        completed: false,
        createdAt: 1_700_000_000_000,
      },
      {
        id: 't_high',
        priority: 'high',
        completed: false,
        createdAt: 1_700_000_000_000,
      },
    ];

    const sortedTasks = sortTasks(tasks);

    expect(sortedTasks.map((task) => task.id)).toEqual([
      't_high',
      't_medium',
      't_low',
    ]);
  });
  it('UT-TODO-012: sorts newest tasks first when priorities match', () => {
    const tasks = [
      {
        id: 't_older',
        priority: 'medium',
        completed: false,
        createdAt: 1_700_000_000_000,
      },
      {
        id: 't_newer',
        priority: 'medium',
        completed: false,
        createdAt: 1_700_000_100_000,
      },
    ];

    const sortedTasks = sortTasks(tasks);

    expect(sortedTasks.map((task) => task.id)).toEqual(['t_newer', 't_older']);
  });
  it('UT-TODO-013: does not mutate input and returns empty for empty input', () => {
    const tasks = [
      {
        id: 't_completed',
        priority: 'high',
        completed: true,
        createdAt: 1_700_000_100_000,
      },
      {
        id: 't_unfinished',
        priority: 'low',
        completed: false,
        createdAt: 1_700_000_000_000,
      },
    ];
    const originalTasks = [...tasks];

    const sortedTasks = sortTasks(tasks);

    expect(tasks).toEqual(originalTasks);
    expect(sortedTasks).not.toBe(tasks);
    expect(sortTasks([])).toEqual([]);
  });
  it('UT-TODO-014: escapes HTML special characters without double encoding', () => {
    expect(escapeHtml('&<>"\'')).toBe('&amp;&lt;&gt;&quot;&#039;');
  });
  it('UT-TODO-015: handles empty strings and numeric input', () => {
    expect(escapeHtml('')).toBe('');
    expect(escapeHtml(123)).toBe('123');
  });
  it('UT-TODO-016: labels known statuses and returns unknown statuses unchanged', () => {
    expect(statusLabel('todo')).toBe('To do');
    expect(statusLabel('in-progress')).toBe('In progress');
    expect(statusLabel('blocked')).toBe('Blocked');
    expect(statusLabel('done')).toBe('Done');
    expect(statusLabel('custom')).toBe('custom');
  });
  it('UT-TODO-017: returns an empty array when storage is empty', () => {
    localStorage.clear();

    expect(loadTasks()).toEqual([]);
  });
  it('UT-TODO-018: returns an empty array for invalid JSON and non-array data', () => {
    localStorage.setItem('todo_tasks_v1', '{invalid json');
    expect(loadTasks()).toEqual([]);

    localStorage.setItem('todo_tasks_v1', JSON.stringify({ task: 'value' }));
    expect(loadTasks()).toEqual([]);
  });
  it('UT-TODO-019: saves and restores the task list using todo_tasks_v1', () => {
    localStorage.clear();
    const tasks = [
      {
        id: 't_saved',
        topic: 'Saved task',
        priority: 'high',
        status: 'todo',
        description: 'Task description',
        completed: false,
        createdAt: 1_700_000_000_000,
        updatedAt: 1_700_000_000_000,
      },
    ];

    saveTasks(tasks);

    expect(localStorage.getItem('todo_tasks_v1')).toBe(JSON.stringify(tasks));
    expect(loadTasks()).toEqual(tasks);
  });
  it('UT-TODO-020: propagates storage errors when saving tasks', () => {
    vi.stubGlobal('localStorage', {
      setItem() {
        throw new Error('Storage unavailable');
      },
    });

    try {
      expect(() => saveTasks([])).toThrow('Storage unavailable');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

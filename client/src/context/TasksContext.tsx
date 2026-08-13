import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api, ApiClientError } from '../api/client';
import { useAuth } from './AuthContext';
import { Task, TaskFilter } from '../types';
import { friendlyError } from '../utils/validation';

interface TasksContextValue {
  tasks: Task[];
  filteredTasks: Task[];
  stats: { total: number; completed: number; remaining: number };
  filter: TaskFilter;
  setFilter: (filter: TaskFilter) => void;
  isLoading: boolean;
  isMutating: boolean;
  error: string | null;
  setError: (error: string | null) => void;
  fetchTasks: () => Promise<void>;
  createTask: (input: { title: string; notes?: string | null }) => Promise<Task>;
  updateTask: (
    id: string,
    input: { title?: string; notes?: string | null; completed?: boolean },
  ) => Promise<Task>;
  toggleComplete: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  getTaskById: (id: string) => Task | undefined;
}

const TasksContext = createContext<TasksContextValue | undefined>(undefined);

export function TasksProvider({ children }: { children: React.ReactNode }) {
  const { getAccessToken, isAuthenticated } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const requestId = useRef(0);

  const fetchTasks = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setTasks([]);
      return;
    }
    const id = ++requestId.current;
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.listTasks(token);
      if (id === requestId.current) {
        setTasks(data.tasks);
      }
    } catch (err) {
      if (id === requestId.current) {
        setError(
          err instanceof ApiClientError
            ? err.message
            : friendlyError(err, 'Failed to load tasks'),
        );
      }
    } finally {
      if (id === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTasks();
    } else {
      setTasks([]);
      setError(null);
      setFilter('all');
    }
  }, [isAuthenticated, fetchTasks]);

  const createTask = useCallback(
    async (input: { title: string; notes?: string | null }) => {
      const token = getAccessToken();
      if (!token) throw new Error('Not authenticated');
      setIsMutating(true);
      setError(null);
      try {
        const data = await api.createTask(token, input);
        setTasks((prev) => [data.task, ...prev.filter((t) => t.id !== data.task.id)]);
        return data.task;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : friendlyError(err, 'Failed to create task');
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [getAccessToken],
  );

  const updateTask = useCallback(
    async (
      id: string,
      input: { title?: string; notes?: string | null; completed?: boolean },
    ) => {
      const token = getAccessToken();
      if (!token) throw new Error('Not authenticated');
      setIsMutating(true);
      setError(null);
      try {
        const data = await api.updateTask(token, id, input);
        setTasks((prev) => prev.map((t) => (t.id === id ? data.task : t)));
        return data.task;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : friendlyError(err, 'Failed to update task');
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [getAccessToken],
  );

  const toggleComplete = useCallback(
    async (task: Task) => {
      const token = getAccessToken();
      if (!token) throw new Error('Not authenticated');
      const next = !task.completed;
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: next } : t)),
      );
      try {
        const data = await api.completeTask(token, task.id, next);
        setTasks((prev) => prev.map((t) => (t.id === task.id ? data.task : t)));
      } catch (err) {
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, completed: task.completed } : t)),
        );
        const message =
          err instanceof ApiClientError
            ? err.message
            : friendlyError(err, 'Failed to update task');
        setError(message);
        throw err;
      }
    },
    [getAccessToken],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const token = getAccessToken();
      if (!token) throw new Error('Not authenticated');
      let snapshot: Task[] = [];
      setTasks((prev) => {
        snapshot = prev;
        return prev.filter((t) => t.id !== id);
      });
      setIsMutating(true);
      try {
        await api.deleteTask(token, id);
      } catch (err) {
        setTasks(snapshot);
        const message =
          err instanceof ApiClientError
            ? err.message
            : friendlyError(err, 'Failed to delete task');
        setError(message);
        throw err;
      } finally {
        setIsMutating(false);
      }
    },
    [getAccessToken],
  );

  const filteredTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.completed);
    if (filter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    return { total, completed, remaining: total - completed };
  }, [tasks]);

  const value = useMemo<TasksContextValue>(
    () => ({
      tasks,
      filteredTasks,
      stats,
      filter,
      setFilter,
      isLoading,
      isMutating,
      error,
      setError,
      fetchTasks,
      createTask,
      updateTask,
      toggleComplete,
      deleteTask,
      getTaskById: (id: string) => tasks.find((t) => t.id === id),
    }),
    [
      tasks,
      filteredTasks,
      stats,
      filter,
      isLoading,
      isMutating,
      error,
      fetchTasks,
      createTask,
      updateTask,
      toggleComplete,
      deleteTask,
    ],
  );

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>;
}

export function useTasks() {
  const ctx = useContext(TasksContext);
  if (!ctx) {
    throw new Error('useTasks must be used within TasksProvider');
  }
  return ctx;
}

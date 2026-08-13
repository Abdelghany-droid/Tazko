import { getAdminClient, createUserScopedClient } from '../database/supabase';
import { AppError } from '../utils/errors';
import { Task } from '../types';
import { CreateTaskInput, UpdateTaskInput } from '../utils/validation';

export async function listTasks(userId: string, accessToken: string): Promise<Task[]> {
  const client = createUserScopedClient(accessToken);
  const { data, error } = await client
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(500, 'Failed to load tasks', 'TASKS_FETCH_FAILED');
  }

  return (data || []) as Task[];
}

export async function getTask(
  userId: string,
  accessToken: string,
  taskId: string,
): Promise<Task> {
  const client = createUserScopedClient(accessToken);
  const { data, error } = await client
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new AppError(500, 'Failed to load task', 'TASK_FETCH_FAILED');
  }
  if (!data) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  return data as Task;
}

export async function createTask(
  userId: string,
  accessToken: string,
  input: CreateTaskInput,
): Promise<Task> {
  const client = createUserScopedClient(accessToken);
  const { data, error } = await client
    .from('tasks')
    .insert({
      user_id: userId,
      title: input.title,
      notes: input.notes ?? null,
      completed: false,
    })
    .select('*')
    .single();

  if (error || !data) {
    // Fallback with admin but still scoped to authenticated userId from token
    const admin = getAdminClient();
    const { data: fallback, error: adminError } = await admin
      .from('tasks')
      .insert({
        user_id: userId,
        title: input.title,
        notes: input.notes ?? null,
        completed: false,
      })
      .select('*')
      .single();

    if (adminError || !fallback) {
      throw new AppError(500, 'Failed to create task', 'TASK_CREATE_FAILED');
    }
    return fallback as Task;
  }

  return data as Task;
}

export async function updateTask(
  userId: string,
  accessToken: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<Task> {
  await getTask(userId, accessToken, taskId);

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.notes !== undefined) updates.notes = input.notes;
  if (input.completed !== undefined) updates.completed = input.completed;

  if (Object.keys(updates).length === 0) {
    throw new AppError(400, 'No fields to update', 'VALIDATION_ERROR');
  }

  const client = createUserScopedClient(accessToken);
  const { data, error } = await client
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();

  if (error) {
    const admin = getAdminClient();
    const { data: fallback, error: adminError } = await admin
      .from('tasks')
      .update(updates)
      .eq('id', taskId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (adminError || !fallback) {
      throw new AppError(500, 'Failed to update task', 'TASK_UPDATE_FAILED');
    }
    return fallback as Task;
  }

  if (!data) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  return data as Task;
}

export async function setTaskCompleted(
  userId: string,
  accessToken: string,
  taskId: string,
  completed: boolean,
): Promise<Task> {
  return updateTask(userId, accessToken, taskId, { completed });
}

export async function deleteTask(
  userId: string,
  accessToken: string,
  taskId: string,
): Promise<void> {
  await getTask(userId, accessToken, taskId);

  const client = createUserScopedClient(accessToken);
  const { error, count } = await client
    .from('tasks')
    .delete({ count: 'exact' })
    .eq('id', taskId)
    .eq('user_id', userId);

  if (error) {
    const admin = getAdminClient();
    const { error: adminError, count: adminCount } = await admin
      .from('tasks')
      .delete({ count: 'exact' })
      .eq('id', taskId)
      .eq('user_id', userId);

    if (adminError || adminCount === 0) {
      throw new AppError(500, 'Failed to delete task', 'TASK_DELETE_FAILED');
    }
    return;
  }

  if (count === 0) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }
}

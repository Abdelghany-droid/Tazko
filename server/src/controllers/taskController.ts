import { Request, Response, NextFunction } from 'express';
import * as taskService from '../services/taskService';
import { AppError } from '../utils/errors';

function requireUser(req: Request) {
  if (!req.user || !req.accessToken) {
    throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
  }
  return { userId: req.user.id, accessToken: req.accessToken };
}

function paramId(req: Request): string {
  const id = req.params.id;
  if (typeof id !== 'string' || !id) {
    throw new AppError(400, 'Invalid task id', 'VALIDATION_ERROR');
  }
  return id;
}

export async function listTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, accessToken } = requireUser(req);
    const tasks = await taskService.listTasks(userId, accessToken);
    res.status(200).json({ success: true, data: { tasks } });
  } catch (err) {
    next(err);
  }
}

export async function getTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, accessToken } = requireUser(req);
    const task = await taskService.getTask(userId, accessToken, paramId(req));
    res.status(200).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
}

export async function createTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, accessToken } = requireUser(req);
    const task = await taskService.createTask(userId, accessToken, req.body);
    res.status(201).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
}

export async function updateTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, accessToken } = requireUser(req);
    const task = await taskService.updateTask(userId, accessToken, paramId(req), req.body);
    res.status(200).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
}

export async function completeTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, accessToken } = requireUser(req);
    const completed = req.body.completed ?? true;
    const task = await taskService.setTaskCompleted(
      userId,
      accessToken,
      paramId(req),
      completed,
    );
    res.status(200).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction) {
  try {
    const { userId, accessToken } = requireUser(req);
    await taskService.deleteTask(userId, accessToken, paramId(req));
    res.status(200).json({ success: true, data: { message: 'Task deleted' } });
  } catch (err) {
    next(err);
  }
}

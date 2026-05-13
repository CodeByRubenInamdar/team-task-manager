const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');

const router = express.Router();

// @route   POST /api/projects/:projectId/tasks
// @desc    Create a new task in a project
// @access  Private (admin only)
router.post('/:projectId/tasks', auth, roleCheck('admin'), [
  body('title').trim().isLength({ min: 2, max: 200 }).withMessage('Title must be 2-200 characters'),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('assignedTo').optional().isMongoId().withMessage('Invalid user ID'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('status').optional().isIn(['todo', 'in-progress', 'review', 'done']),
  body('dueDate').optional().isISO8601().withMessage('Invalid date format'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { title, description, assignedTo, priority, status, dueDate } = req.body;

    // If assigning, verify user is a member
    if (assignedTo) {
      const isMember = req.project.members.some(
        (m) => m.user.toString() === assignedTo
      );
      if (!isMember) {
        return res.status(400).json({ message: 'Assigned user is not a member of this project.' });
      }
    }

    const task = await Task.create({
      title,
      description: description || '',
      project: req.params.projectId,
      assignedTo: assignedTo || null,
      createdBy: req.user._id,
      priority: priority || 'medium',
      status: status || 'todo',
      dueDate: dueDate || null,
    });

    await task.populate('assignedTo', 'name email avatar');
    await task.populate('createdBy', 'name email avatar');

    res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: 'Server error creating task.' });
  }
});

// @route   GET /api/projects/:projectId/tasks
// @desc    Get all tasks for a project
// @access  Private (member)
router.get('/:projectId/tasks', auth, roleCheck('admin', 'member'), async (req, res) => {
  try {
    const { status, priority, assignedTo, sort } = req.query;
    const filter = { project: req.params.projectId };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;

    let sortObj = { createdAt: -1 };
    if (sort === 'dueDate') sortObj = { dueDate: 1 };
    if (sort === 'priority') sortObj = { priority: -1 };

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort(sortObj);

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ message: 'Server error fetching tasks.' });
  }
});

// @route   PUT /api/projects/:projectId/tasks/:taskId
// @desc    Update a task
// @access  Private (admin can update all, members can update status of assigned tasks)
router.put('/:projectId/tasks/:taskId', auth, roleCheck('admin', 'member'), [
  body('title').optional().trim().isLength({ min: 2, max: 200 }),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('assignedTo').optional({ nullable: true }),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('status').optional().isIn(['todo', 'in-progress', 'review', 'done']),
  body('dueDate').optional({ nullable: true }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const task = await Task.findOne({
      _id: req.params.taskId,
      project: req.params.projectId,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    // Members can only update status of their assigned tasks
    if (req.userRole === 'member') {
      if (task.assignedTo?.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'You can only update tasks assigned to you.' });
      }
      // Members can only change status
      if (req.body.status) task.status = req.body.status;
    } else {
      // Admin can update everything
      const { title, description, assignedTo, priority, status, dueDate } = req.body;
      if (title) task.title = title;
      if (description !== undefined) task.description = description;
      if (assignedTo !== undefined) task.assignedTo = assignedTo || null;
      if (priority) task.priority = priority;
      if (status) task.status = status;
      if (dueDate !== undefined) task.dueDate = dueDate || null;
    }

    await task.save();
    await task.populate('assignedTo', 'name email avatar');
    await task.populate('createdBy', 'name email avatar');

    res.json(task);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: 'Server error updating task.' });
  }
});

// @route   DELETE /api/projects/:projectId/tasks/:taskId
// @desc    Delete a task
// @access  Private (admin only)
router.delete('/:projectId/tasks/:taskId', auth, roleCheck('admin'), async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({
      _id: req.params.taskId,
      project: req.params.projectId,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found.' });
    }

    res.json({ message: 'Task deleted successfully.' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ message: 'Server error deleting task.' });
  }
});

module.exports = router;

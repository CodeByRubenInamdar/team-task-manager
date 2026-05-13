const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/dashboard
// @desc    Get dashboard data for the current user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    // Get all projects user is part of
    const projects = await Project.find({
      $or: [
        { owner: req.user._id },
        { 'members.user': req.user._id },
      ],
    });

    const projectIds = projects.map((p) => p._id);

    // Get all tasks from user's projects
    const allTasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignedTo', 'name email avatar')
      .populate('project', 'name color')
      .sort({ createdAt: -1 });

    // Tasks assigned to user
    const myTasks = allTasks.filter(
      (t) => t.assignedTo && t.assignedTo._id.toString() === req.user._id.toString()
    );

    // Overdue tasks (due date passed, not done)
    const now = new Date();
    const overdueTasks = allTasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'done'
    );

    // Status breakdown
    const statusCounts = {
      todo: allTasks.filter((t) => t.status === 'todo').length,
      'in-progress': allTasks.filter((t) => t.status === 'in-progress').length,
      review: allTasks.filter((t) => t.status === 'review').length,
      done: allTasks.filter((t) => t.status === 'done').length,
    };

    // Priority breakdown
    const priorityCounts = {
      low: allTasks.filter((t) => t.priority === 'low').length,
      medium: allTasks.filter((t) => t.priority === 'medium').length,
      high: allTasks.filter((t) => t.priority === 'high').length,
      urgent: allTasks.filter((t) => t.priority === 'urgent').length,
    };

    // Recent tasks (last 10)
    const recentTasks = allTasks.slice(0, 10);

    res.json({
      totalProjects: projects.length,
      totalTasks: allTasks.length,
      myTasks: myTasks.length,
      overdueTasks: overdueTasks.length,
      statusCounts,
      priorityCounts,
      recentTasks,
      overdueTasksList: overdueTasks.slice(0, 5),
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error fetching dashboard data.' });
  }
});

module.exports = router;

const Project = require('../models/Project');

/**
 * Middleware to check if user has the required role in a project.
 * Expects projectId in req.params or req.body.
 * @param  {...string} roles - Allowed roles ('admin', 'member')
 */
const roleCheck = (...roles) => {
  return async (req, res, next) => {
    try {
      const projectId = req.params.projectId || req.body.project;
      if (!projectId) {
        return res.status(400).json({ message: 'Project ID is required.' });
      }

      const project = await Project.findById(projectId);
      if (!project) {
        return res.status(404).json({ message: 'Project not found.' });
      }

      // Project owner always has full access
      if (project.owner.toString() === req.user._id.toString()) {
        req.project = project;
        req.userRole = 'admin';
        return next();
      }

      // Check member role
      const member = project.members.find(
        (m) => m.user.toString() === req.user._id.toString()
      );

      if (!member) {
        return res.status(403).json({ message: 'You are not a member of this project.' });
      }

      if (!roles.includes(member.role)) {
        return res.status(403).json({ message: 'You do not have permission for this action.' });
      }

      req.project = project;
      req.userRole = member.role;
      next();
    } catch (error) {
      return res.status(500).json({ message: 'Server error checking permissions.' });
    }
  };
};

module.exports = roleCheck;

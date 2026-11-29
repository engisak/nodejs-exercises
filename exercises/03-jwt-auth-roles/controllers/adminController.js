// GET /admin/dashboard  (protect + authorize('admin') run first)
export const getDashboard = (req, res) => {
  res.json({ message: `Welcome to the admin dashboard, ${req.user.name}` });
};

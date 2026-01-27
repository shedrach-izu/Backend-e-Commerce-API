// Check if logged-in user owns the resource
export const ownerOnly = (model) => async (req, res, next) => {
  try {
    const resource = await model.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: "Not found" });

    if (resource.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You do not own this resource" });
    }

    next();
  } catch (error) {
    console.error("OwnerOnly middleware error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

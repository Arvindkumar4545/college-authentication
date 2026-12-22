const canManageEvent = (event, user) => {
  if (user.role === "admin") return true;
  if (user.role !== "organizer") return false;

  const userId = user._id.toString();
  return event.createdBy.toString() === userId ||
    event.authorizedOrganizers.some((organizer) =>
      organizer.toString() === userId
    );
};

module.exports = { canManageEvent };

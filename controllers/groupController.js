/**
 * @module controllers/groupController
 * @description Handles group chat business logic:
 * creation, member management, deletion, and group message retrieval.
 */

const Group = require("../models/groupModel");
const Chat = require("../models/chatModel");

/**
 * Create a new group.
 * The creator becomes the admin and first member.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const createGroup = async (req, res) => {
  try {
    const { name, members } = req.body;
    const adminId = req.session.user._id;

    if (!name || !name.trim()) {
      return res.status(400).send({ success: false, msg: "Group name is required." });
    }

    // Parse members — expect a comma-separated string or an array
    let memberIds = [];
    if (typeof members === "string") {
      memberIds = members.split(",").map((id) => id.trim()).filter(Boolean);
    } else if (Array.isArray(members)) {
      memberIds = members;
    }

    // Always include the admin as a member
    if (!memberIds.includes(adminId.toString())) {
      memberIds.push(adminId);
    }

    const group = new Group({
      name: name.trim(),
      admin: adminId,
      members: memberIds,
      avatar: req.file ? "images/" + req.file.filename : null,
    });

    const savedGroup = await group.save();

    // Populate the group for the response
    const populatedGroup = await Group.findById(savedGroup._id)
      .populate("members", "name image is_online")
      .populate("admin", "name");

    res.status(200).send({ success: true, data: populatedGroup });
  } catch (error) {
    console.error("[Controller] createGroup:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/**
 * Add a member to an existing group.
 * Only the group admin can add members.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const addMember = async (req, res) => {
  try {
    const { groupId, userId } = req.body;
    const adminId = req.session.user._id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).send({ success: false, msg: "Group not found." });
    }
    if (group.admin.toString() !== adminId.toString()) {
      return res.status(403).send({ success: false, msg: "Only the admin can add members." });
    }

    await Group.findByIdAndUpdate(groupId, {
      $addToSet: { members: userId },
    });

    res.status(200).send({ success: true, msg: "Member added." });
  } catch (error) {
    console.error("[Controller] addMember:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/**
 * Remove a member from a group.
 * Only the group admin can remove members.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const removeMember = async (req, res) => {
  try {
    const { groupId, userId } = req.body;
    const adminId = req.session.user._id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).send({ success: false, msg: "Group not found." });
    }
    if (group.admin.toString() !== adminId.toString()) {
      return res.status(403).send({ success: false, msg: "Only the admin can remove members." });
    }
    if (userId === adminId.toString()) {
      return res.status(400).send({ success: false, msg: "Admin cannot remove themselves." });
    }

    await Group.findByIdAndUpdate(groupId, {
      $pull: { members: userId },
    });

    res.status(200).send({ success: true, msg: "Member removed." });
  } catch (error) {
    console.error("[Controller] removeMember:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

/**
 * Delete a group entirely.
 * Only the group admin can delete the group. Also deletes all group messages.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
const deleteGroup = async (req, res) => {
  try {
    const { groupId } = req.body;
    const adminId = req.session.user._id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).send({ success: false, msg: "Group not found." });
    }
    if (group.admin.toString() !== adminId.toString()) {
      return res.status(403).send({ success: false, msg: "Only the admin can delete this group." });
    }

    // Delete all messages in the group
    await Chat.deleteMany({ group_id: groupId });
    await Group.findByIdAndDelete(groupId);

    res.status(200).send({ success: true, msg: "Group deleted." });
  } catch (error) {
    console.error("[Controller] deleteGroup:", error.message);
    res.status(400).send({ success: false, msg: error.message });
  }
};

module.exports = {
  createGroup,
  addMember,
  removeMember,
  deleteGroup,
};

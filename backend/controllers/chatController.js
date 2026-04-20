import { Conversation } from "../models/Conversation.js";
import { Message } from "../models/Message.js";
import { User } from "../models/User.js";
import { getMySQLPool, isMySQLMode } from "../config/mysql.js";
import { emitMessageToRecipients } from "../sockets/emitChat.js";

const parseJSONSafe = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const accessConversation = async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    return res.status(400).send("UserId param not sent with request");
  }

  if (isMySQLMode()) {
    try {
      const pool = getMySQLPool();
      const me = String(req.user._id);
      const peer = String(userId);

      const [rows] = await pool.query(
        "SELECT * FROM conversations ORDER BY updated_at DESC"
      );
      let found = rows.find((r) => {
        const participants = parseJSONSafe(r.participants, []).map(String);
        return participants.includes(me) && participants.includes(peer) && participants.length === 2;
      });

      if (!found) {
        const [inserted] = await pool.query(
          "INSERT INTO conversations (participants) VALUES (?)",
          [JSON.stringify([me, peer])]
        );
        const [created] = await pool.query("SELECT * FROM conversations WHERE id = ? LIMIT 1", [inserted.insertId]);
        found = created[0];
      }

      return res.status(200).json({
        _id: String(found.id),
        participants: parseJSONSafe(found.participants, []),
        lastMessage: found.last_message_id ? String(found.last_message_id) : null,
        updatedAt: found.updated_at
      });
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }

  let isChat = await Conversation.find({
    participants: { $all: [req.user._id, userId] }
  })
    .populate("participants", "-password")
    .populate("lastMessage");

  isChat = await User.populate(isChat, {
    path: "lastMessage.sender",
    select: "name avatarUrl email"
  });

  if (isChat.length > 0) {
    res.send(isChat[0]);
  } else {
    var chatData = {
      participants: [req.user._id, userId]
    };

    try {
      const createdChat = await Conversation.create(chatData);
      const FullChat = await Conversation.findOne({ _id: createdChat._id }).populate(
        "participants",
        "-password"
      );
      res.status(200).json(FullChat);
    } catch (error) {
      res.status(400).json({ message: error.message });
    }
  }
};

export const fetchConversations = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const me = String(req.user._id);
      const [convRows] = await pool.query("SELECT * FROM conversations ORDER BY updated_at DESC");
      const matched = convRows.filter((r) => parseJSONSafe(r.participants, []).map(String).includes(me));
      if (!matched.length) return res.status(200).send([]);

      const participantIds = Array.from(
        new Set(matched.flatMap((r) => parseJSONSafe(r.participants, []).map(String)))
      );
      let usersById = {};
      if (participantIds.length) {
        const [users] = await pool.query(
          `SELECT id, name, email, avatar_url FROM users WHERE id IN (${participantIds.map(() => "?").join(",")})`,
          participantIds
        );
        usersById = users.reduce((acc, u) => {
          acc[String(u.id)] = { _id: String(u.id), name: u.name, email: u.email, avatarUrl: u.avatar_url };
          return acc;
        }, {});
      }

      const lastMessageIds = matched.map((r) => r.last_message_id).filter(Boolean);
      let msgById = {};
      if (lastMessageIds.length) {
        const [messages] = await pool.query(
          `SELECT m.*, u.name AS sender_name, u.email AS sender_email, u.avatar_url AS sender_avatar
           FROM messages m
           LEFT JOIN users u ON u.id = m.sender_id
           WHERE m.id IN (${lastMessageIds.map(() => "?").join(",")})`,
          lastMessageIds
        );
        msgById = messages.reduce((acc, m) => {
          acc[String(m.id)] = {
            _id: String(m.id),
            content: m.content,
            sender: {
              _id: String(m.sender_id),
              name: m.sender_name,
              email: m.sender_email,
              avatarUrl: m.sender_avatar
            },
            createdAt: m.created_at
          };
          return acc;
        }, {});
      }

      const result = matched.map((r) => {
        const participants = parseJSONSafe(r.participants, []).map((id) => usersById[String(id)] || { _id: String(id) });
        return {
          _id: String(r.id),
          participants,
          lastMessage: r.last_message_id ? msgById[String(r.last_message_id)] || null : null,
          updatedAt: r.updated_at
        };
      });
      return res.status(200).send(result);
    }

    Conversation.find({ participants: { $elemMatch: { $eq: req.user._id } } })
      .populate("participants", "-password")
      .populate("lastMessage")
      .sort({ updatedAt: -1 })
      .then(async (results) => {
        results = await User.populate(results, {
          path: "lastMessage.sender",
          select: "name avatarUrl email"
        });
        res.status(200).send(results);
      });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const sendMessage = async (req, res) => {
  const { content, conversationId } = req.body;

  if (!content || !conversationId) {
    return res.sendStatus(400);
  }

  if (isMySQLMode()) {
    try {
      const pool = getMySQLPool();
      const [inserted] = await pool.query(
        "INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)",
        [conversationId, req.user._id, content]
      );
      await pool.query("UPDATE conversations SET last_message_id = ? WHERE id = ?", [
        inserted.insertId,
        conversationId
      ]);

      const [rows] = await pool.query(
        `SELECT m.*, u.name AS sender_name, u.email AS sender_email, u.avatar_url AS sender_avatar
         FROM messages m
         LEFT JOIN users u ON u.id = m.sender_id
         WHERE m.id = ? LIMIT 1`,
        [inserted.insertId]
      );
      const [convs] = await pool.query("SELECT * FROM conversations WHERE id = ? LIMIT 1", [conversationId]);
      const conv = convs[0];
      const participantIds = parseJSONSafe(conv.participants, []);
      let participants = [];
      if (participantIds.length) {
        const [users] = await pool.query(
          `SELECT id, name, email, avatar_url FROM users WHERE id IN (${participantIds.map(() => "?").join(",")})`,
          participantIds
        );
        participants = users.map((u) => ({
          _id: String(u.id),
          name: u.name,
          email: u.email,
          avatarUrl: u.avatar_url
        }));
      }

      const payload = {
        _id: String(rows[0].id),
        sender: {
          _id: String(rows[0].sender_id),
          name: rows[0].sender_name,
          avatarUrl: rows[0].sender_avatar
        },
        content: rows[0].content,
        conversation: {
          _id: String(conv.id),
          participants
        },
        createdAt: rows[0].created_at
      };
      const io = req.app.get("io");
      emitMessageToRecipients(io, payload, req.user._id);
      return res.json(payload);
    } catch (error) {
      return res.status(400).json({ message: error.message });
    }
  }

  var newMessage = {
    sender: req.user._id,
    content: content,
    conversation: conversationId
  };

  try {
    var message = await Message.create(newMessage);

    message = await message.populate("sender", "name avatarUrl");
    message = await message.populate("conversation");
    message = await User.populate(message, {
      path: "conversation.participants",
      select: "name avatarUrl email"
    });

    await Conversation.findByIdAndUpdate(req.body.conversationId, { lastMessage: message });

    const payload = message.toJSON ? message.toJSON() : message;
    const io = req.app.get("io");
    emitMessageToRecipients(io, payload, req.user._id);
    res.json(payload);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const allMessages = async (req, res) => {
  try {
    if (isMySQLMode()) {
      const pool = getMySQLPool();
      const [messages] = await pool.query(
        `SELECT m.*, u.name AS sender_name, u.email AS sender_email, u.avatar_url AS sender_avatar
         FROM messages m
         LEFT JOIN users u ON u.id = m.sender_id
         WHERE m.conversation_id = ?
         ORDER BY m.created_at ASC`,
        [req.params.conversationId]
      );
      const [convs] = await pool.query("SELECT * FROM conversations WHERE id = ? LIMIT 1", [req.params.conversationId]);
      const conv = convs[0] || null;
      return res.json(
        messages.map((m) => ({
          _id: String(m.id),
          sender: {
            _id: String(m.sender_id),
            name: m.sender_name,
            email: m.sender_email,
            avatarUrl: m.sender_avatar
          },
          content: m.content,
          conversation: conv
            ? {
                _id: String(conv.id),
                participants: parseJSONSafe(conv.participants, [])
              }
            : String(req.params.conversationId),
          createdAt: m.created_at
        }))
      );
    }

    const messages = await Message.find({ conversation: req.params.conversationId })
      .populate("sender", "name avatarUrl email")
      .populate("conversation");
    res.json(messages);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

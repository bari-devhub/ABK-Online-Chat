import { auth, db } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import {
  ref as dbRef,
  onValue,
  set,
  push,
  update,
  get,
  child,
  query,
  orderByChild,
  limitToLast
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

// DOM Elements
const loadingScreen = document.getElementById("loadingScreen");
const sidebar = document.getElementById("sidebar");
const chatsList = document.getElementById("chatsList");
const searchChats = document.getElementById("searchChats");
const btnNewChat = document.getElementById("btnNewChat");
const btnTheme = document.getElementById("btnTheme");
const btnMenu = document.getElementById("btnMenu");

const emptyChatState = document.getElementById("emptyChatState");
const chatArea = document.getElementById("chatArea");
const chatHeader = document.getElementById("chatHeader");
const chatUserName = document.getElementById("chatUserName");
const chatUserImg = document.getElementById("chatUserImg");
const onlineStatus = document.getElementById("onlineStatus");
const messagesContainer = document.getElementById("messagesContainer");
const messageInput = document.getElementById("messageInput");
const fileInput = document.getElementById("fileInput");
const btnSend = document.getElementById("btnSend");
const btnAttach = document.getElementById("btnAttach");
const btnEmoji = document.getElementById("btnEmoji");
const btnCall = document.getElementById("btnCall");
const btnVideo = document.getElementById("btnVideo");
const btnInfo = document.getElementById("btnInfo");
const backBtn = document.getElementById("backBtn");

const newChatModal = document.getElementById("newChatModal");
const closeNewChat = document.getElementById("closeNewChat");
const usersList = document.getElementById("usersList");
const searchUsers = document.getElementById("searchUsers");

const contactModal = document.getElementById("contactModal");
const closeContact = document.getElementById("closeContact");
const profileModal = document.getElementById("profileModal");
const closeProfile = document.getElementById("closeProfile");
const btnLogout = document.getElementById("btnLogout");
const btnStartChat = document.getElementById("btnStartChat");

// State
let currentUser = null;
let currentChatId = null;
let currentChatUserId = null;
let currentChatUserData = null;
let allChats = {};
let allMessages = {};

// Initialize
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "index.html";
    return;
  }

  currentUser = user;
  
  // Update user status
  await updateUserStatus(true);

  // Load user profile
  loadUserProfile();

  // Load chats
  loadChats();

  // Setup theme
  setupTheme();

  // Hide loading
  setTimeout(() => {
    loadingScreen.classList.add("hidden");
  }, 500);
});

// Theme Setup
function setupTheme() {
  const isDark = localStorage.getItem("theme") === "dark";
  if (isDark) {
    document.body.classList.add("dark-mode");
    btnTheme.innerHTML = '<i class="fas fa-sun"></i>';
  }

  btnTheme.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    const isDark = document.body.classList.contains("dark-mode");
    localStorage.setItem("theme", isDark ? "dark" : "light");
    btnTheme.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
  });
}

// User Status
async function updateUserStatus(online) {
  if (!currentUser) return;
  try {
    await update(dbRef(db, `users/${currentUser.uid}`), {
      online: online,
      lastSeen: Date.now()
    });
  } catch (err) {
    console.error("Error updating status:", err);
  }
}

// Load User Profile
function loadUserProfile() {
  const profileAvatar = document.getElementById("profileAvatar");
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");

  get(dbRef(db, `users/${currentUser.uid}`)).then(snap => {
    if (snap.exists()) {
      const userData = snap.val();
      profileAvatar.src = userData.photoURL || "https://i.pravatar.cc/150?u=" + currentUser.uid;
      profileName.textContent = userData.name || userData.username || "User";
      profileEmail.textContent = userData.email || currentUser.email;
      
      // Store user data for use throughout the app
      currentUser.name = userData.name;
      currentUser.username = userData.username;
      currentUser.photoURL = userData.photoURL;
    }
  }).catch(err => console.error("Error loading profile:", err));
}

// Load Chats
function loadChats() {
  onValue(dbRef(db, `userChats/${currentUser.uid}`), async (snap) => {
    chatsList.innerHTML = "";
    allChats = {};

    if (!snap.exists()) {
      chatsList.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-inbox"></i>
          <p>No chats yet</p>
          <small>Start a conversation to begin</small>
        </div>
      `;
      return;
    }

    const chatsData = snap.val();
    const chatsArray = [];

    for (const [chatId, chatData] of Object.entries(chatsData)) {
      chatsArray.push({ id: chatId, ...chatData });
    }

    // Sort by updatedAt descending
    chatsArray.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    for (const chat of chatsArray) {
      try {
        const userSnap = await get(dbRef(db, `users/${chat.other}`));
        if (!userSnap.exists()) {
          console.warn("User not found:", chat.other);
          continue;
        }

        const userData = userSnap.val();
        
        // Ensure all required fields exist
        if (!userData.name && !userData.username) {
          userData.name = "User";
        }
        if (!userData.photoURL) {
          userData.photoURL = "https://i.pravatar.cc/150?u=" + userData.uid;
        }
        
        allChats[chat.id] = { ...chat, userData };
        renderChatItem(chat.id, chat, userData);
      } catch (err) {
        console.error("Error loading chat:", err);
      }
    }
  });
}

// Render Chat Item
function renderChatItem(chatId, chatData, userData) {
  const item = document.createElement("div");
  item.className = "chat-item";
  item.dataset.chatId = chatId;

  const avatar = document.createElement("img");
  avatar.className = "avatar";
  avatar.src = userData.photoURL || "https://i.pravatar.cc/150?u=" + userData.uid;
  avatar.alt = userData.name;

  const content = document.createElement("div");
  content.className = "chat-item-content";

  const header = document.createElement("div");
  header.className = "chat-item-header";

  const name = document.createElement("h4");
  name.textContent = userData.name || userData.username || "User";

  const time = document.createElement("time");
  time.textContent = formatTime(chatData.updatedAt || Date.now());

  header.appendChild(name);
  header.appendChild(time);

  const preview = document.createElement("div");
  preview.className = "chat-item-preview";
  preview.textContent = chatData.lastMsg || "Start a conversation";

  content.appendChild(header);
  content.appendChild(preview);

  item.appendChild(avatar);
  item.appendChild(content);

  item.addEventListener("click", () => openChat(chatId, chatData.other, userData));

  chatsList.appendChild(item);
}

// Format Time
function formatTime(ms) {
  const date = new Date(ms);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return date.getHours().toString().padStart(2, "0") + ":" + 
           date.getMinutes().toString().padStart(2, "0");
  } else if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  } else {
    return date.getDate() + "/" + (date.getMonth() + 1);
  }
}

// Open Chat
async function openChat(chatId, userId, userData) {
  currentChatId = chatId;
  currentChatUserId = userId;
  currentChatUserData = userData;

  // Update UI
  emptyChatState.style.display = "none";
  chatArea.classList.add("active");

  chatUserName.textContent = userData.name || userData.username || "User";
  chatUserImg.src = userData.photoURL || "https://i.pravatar.cc/150?u=" + userId;
  updateOnlineStatus(userData.online, userData.lastSeen);

  // Mark chat as active
  document.querySelectorAll(".chat-item").forEach(item => {
    item.classList.remove("active");
  });
  document.querySelector(`[data-chat-id="${chatId}"]`)?.classList.add("active");

  // Load messages
  loadMessages(chatId);

  // Close sidebar on mobile
  if (window.innerWidth <= 860) {
    sidebar.classList.remove("active");
  }
}

// Update Online Status
function updateOnlineStatus(online, lastSeen) {
  if (online) {
    onlineStatus.innerHTML = '<i class="fas fa-circle" style="color: #31a24c; font-size: 8px;"></i> Online';
    onlineStatus.style.color = "#666";
  } else {
    const ago = timeAgo(lastSeen);
    onlineStatus.textContent = `Last seen ${ago}`;
    onlineStatus.style.color = "#999";
  }
}

// Time Ago
function timeAgo(ms) {
  const diff = Date.now() - ms;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(ms).toLocaleDateString();
}

// Load Messages
function loadMessages(chatId) {
  messagesContainer.innerHTML = "";
  allMessages = {};

  onValue(dbRef(db, `messages/${chatId}`), (snap) => {
    const messages = [];

    if (snap.exists()) {
      snap.forEach(child => {
        messages.push({ id: child.key, ...child.val() });
      });
    }

    // Sort by timestamp
    messages.sort((a, b) => a.timestamp - b.timestamp);

    messagesContainer.innerHTML = "";

    messages.forEach((msg, index) => {
      allMessages[msg.id] = msg;
      renderMessage(msg, messages[index - 1]);
    });

    // Scroll to bottom
    setTimeout(() => {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 100);

    // Mark as read
    messages.forEach(msg => {
      if (msg.from !== currentUser.uid && !msg.seenAt) {
        update(dbRef(db, `messages/${chatId}/${msg.id}`), {
          seenAt: Date.now()
        }).catch(err => console.error("Error marking as read:", err));
      }
    });
  });
}

// Render Message
function renderMessage(msg, prevMsg) {
  // Skip deleted messages
  if (msg.deleted === true) {
    return;
  }

  const isSent = msg.from === currentUser.uid;
  const showTime = !prevMsg || msg.timestamp - prevMsg.timestamp > 300000; // 5 min gap

  const messageDiv = document.createElement("div");
  messageDiv.className = "message " + (isSent ? "sent" : "received");
  messageDiv.dataset.msgId = msg.id;

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";

  if (msg.type === "text") {
    const text = document.createElement("div");
    text.className = "message-text";
    text.textContent = msg.text;
    
    // Add edited label
    if (msg.edited) {
      const editedLabel = document.createElement("span");
      editedLabel.style.fontSize = "11px";
      editedLabel.style.opacity = "0.7";
      editedLabel.style.marginLeft = "4px";
      editedLabel.textContent = "(edited)";
      text.appendChild(editedLabel);
    }
    
    bubble.appendChild(text);
  } else if (msg.type === "image") {
    const img = document.createElement("img");
    img.className = "message-image";
    img.src = msg.url;
    img.alt = "Image";
    bubble.appendChild(img);
  } else if (msg.type === "file") {
    const a = document.createElement("a");
    a.href = msg.url;
    a.target = "_blank";
    a.innerHTML = '<i class="fas fa-file"></i> ' + (msg.fileName || "File");
    a.style.color = "inherit";
    a.style.textDecoration = "underline";
    bubble.appendChild(a);
  }

  // Add reactions display
  if (msg.reactions && Object.keys(msg.reactions).length > 0) {
    const reactionsDiv = document.createElement("div");
    reactionsDiv.style.marginTop = "6px";
    
    for (const [emoji, users] of Object.entries(msg.reactions)) {
      const reactionSpan = document.createElement("span");
      reactionSpan.className = "message-reaction";
      reactionSpan.title = Object.keys(users).join(", ");
      reactionSpan.textContent = emoji + " " + Object.keys(users).length;
      
      if (users[currentUser.uid]) {
        reactionSpan.classList.add("reacted");
      }
      
      reactionSpan.addEventListener("click", () => toggleReaction(msg.id, emoji));
      reactionsDiv.appendChild(reactionSpan);
    }
    
    bubble.appendChild(reactionsDiv);
  }

  const footer = document.createElement("div");
  footer.className = "message-footer";

  const time = document.createElement("span");
  time.className = "message-time";
  time.textContent = new Date(msg.timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
  footer.appendChild(time);

  if (isSent) {
    const status = document.createElement("span");
    status.className = "message-status";
    status.innerHTML = msg.seenAt ? 
      '<i class="fas fa-check-double"></i>' : 
      '<i class="fas fa-check"></i>';
    footer.appendChild(status);
  }

  // Add 3 dots menu button
  const menuBtn = document.createElement("button");
  menuBtn.className = "icon-btn";
  menuBtn.innerHTML = '<i class="fas fa-ellipsis-v"></i>';
  menuBtn.style.position = "relative";
  menuBtn.style.marginLeft = "auto";
  menuBtn.style.width = "24px";
  menuBtn.style.height = "24px";
  menuBtn.style.padding = "0";
  menuBtn.style.fontSize = "12px";
  menuBtn.addEventListener("click", (e) => showMessageMenu(e, msg.id, isSent));
  footer.appendChild(menuBtn);

  bubble.appendChild(footer);
  messageDiv.appendChild(bubble);

  messagesContainer.appendChild(messageDiv);
}

// Show Message Menu
function showMessageMenu(e, msgId, isSent) {
  e.stopPropagation();
  
  const messageMenu = document.getElementById("messageMenu");
  const msgEditBtn = document.getElementById("msgEdit");
  
  // Show edit only for own messages
  msgEditBtn.style.display = isSent ? "flex" : "none";
  
  // Position menu near the click point
  const rect = e.target.getBoundingClientRect();
  messageMenu.style.top = (rect.bottom + 5) + "px";
  messageMenu.style.left = (rect.left - 150) + "px";
  messageMenu.classList.add("active");
  
  // Store the message ID for menu actions
  messageMenu.dataset.msgId = msgId;
  messageMenu.dataset.isSent = isSent;
}

// Toggle Reaction
async function toggleReaction(msgId, emoji) {
  if (!currentChatId) return;
  
  try {
    const msgRef = dbRef(db, `messages/${currentChatId}/${msgId}`);
    const snap = await get(msgRef);
    const msg = snap.val();
    
    const reactions = msg.reactions || {};
    
    if (!reactions[emoji]) {
      reactions[emoji] = {};
    }
    
    if (reactions[emoji][currentUser.uid]) {
      delete reactions[emoji][currentUser.uid];
      if (Object.keys(reactions[emoji]).length === 0) {
        delete reactions[emoji];
      }
    } else {
      reactions[emoji][currentUser.uid] = Date.now();
    }
    
    await update(msgRef, { reactions });
  } catch (err) {
    console.error("Error toggling reaction:", err);
  }
}

// Send Message
async function sendMessage(text) {
  if (!text.trim() || !currentChatId) return;

  try {
    const msg = {
      from: currentUser.uid,
      to: currentChatUserId,
      type: "text",
      text: text.trim(),
      timestamp: Date.now()
    };

    const msgRef = push(dbRef(db, `messages/${currentChatId}`));
    await set(msgRef, msg);

    // Update chat list
    await update(dbRef(db, `userChats/${currentUser.uid}/${currentChatId}`), {
      lastMsg: text.trim().substring(0, 50),
      updatedAt: Date.now()
    });

    await update(dbRef(db, `userChats/${currentChatUserId}/${currentChatId}`), {
      lastMsg: text.trim().substring(0, 50),
      updatedAt: Date.now()
    });

    messageInput.value = "";
  } catch (err) {
    console.error("Error sending message:", err);
  }
}

// Search Chats
searchChats.addEventListener("input", (e) => {
  const query = e.target.value.toLowerCase();
  const items = document.querySelectorAll(".chat-item");

  items.forEach(item => {
    const name = item.querySelector("h4").textContent.toLowerCase();
    item.style.display = name.includes(query) ? "flex" : "none";
  });
});

// New Chat
btnNewChat.addEventListener("click", () => {
  newChatModal.classList.add("active");
  loadUsers();
});

btnStartChat.addEventListener("click", () => {
  newChatModal.classList.add("active");
  loadUsers();
});

closeNewChat.addEventListener("click", () => {
  newChatModal.classList.remove("active");
});

// Load Users
async function loadUsers() {
  usersList.innerHTML = "";

  try {
    const snap = await get(dbRef(db, "users"));
    const users = [];

    if (snap.exists()) {
      snap.forEach(child => {
        if (child.key !== currentUser.uid) {
          const userData = child.val();
          users.push({ 
            uid: child.key, 
            ...userData
          });
        }
      });
    }

    if (users.length === 0) {
      usersList.innerHTML = '<div style="padding: 20px; text-align: center; color: #666;">No users found</div>';
      return;
    }

    users.forEach(user => renderUserItem(user));
  } catch (err) {
    console.error("Error loading users:", err);
    usersList.innerHTML = '<div style="padding: 20px; text-align: center; color: red;">Error loading users</div>';
  }
}

// Render User Item
function renderUserItem(user) {
  const item = document.createElement("div");
  item.className = "user-item";

  const avatar = document.createElement("img");
  avatar.className = "avatar";
  avatar.src = user.photoURL || "https://i.pravatar.cc/150?u=" + user.uid;

  const content = document.createElement("div");
  content.className = "user-item-content";

  const name = document.createElement("h4");
  name.textContent = user.name || user.username || "User";

  const username = document.createElement("small");
  username.textContent = "@" + (user.username || user.uid.substring(0, 8));

  content.appendChild(name);
  content.appendChild(username);

  item.appendChild(avatar);
  item.appendChild(content);

  item.addEventListener("click", () => startChat(user.uid, user));

  usersList.appendChild(item);
}

// Search Users
searchUsers.addEventListener("input", (e) => {
  const query = e.target.value.toLowerCase();
  const items = document.querySelectorAll(".user-item");

  items.forEach(item => {
    const name = item.querySelector("h4").textContent.toLowerCase();
    const username = item.querySelector("small").textContent.toLowerCase();
    item.style.display = (name + username).includes(query) ? "flex" : "none";
  });
});

// Start Chat
async function startChat(userId, userData) {
  const chatId = currentUser.uid < userId ? 
    currentUser.uid + "_" + userId : 
    userId + "_" + currentUser.uid;

  try {
    await set(dbRef(db, `userChats/${currentUser.uid}/${chatId}`), {
      other: userId,
      lastMsg: "",
      updatedAt: Date.now()
    });

    await set(dbRef(db, `userChats/${userId}/${chatId}`), {
      other: currentUser.uid,
      lastMsg: "",
      updatedAt: Date.now()
    });

    newChatModal.classList.remove("active");
    openChat(chatId, userId, userData);
  } catch (err) {
    console.error("Error starting chat:", err);
  }
}

// Message Input
messageInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    btnSend.click();
  }
});

btnSend.addEventListener("click", () => {
  sendMessage(messageInput.value);
});

// Emoji
btnEmoji.addEventListener("click", () => {
  const emojis = ["😊", "😂", "🥰", "😍", "🤔", "😢", "😡", "👍", "❤️", "🎉", "🔥", "✨"];
  const emoji = emojis[Math.floor(Math.random() * emojis.length)];
  messageInput.value += emoji;
  messageInput.focus();
});

// Attach File
btnAttach.addEventListener("click", () => {
  fileInput.click();
});

fileInput.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file || !currentChatId) return;

  const msg = {
    from: currentUser.uid,
    to: currentChatUserId,
    type: "file",
    fileName: file.name,
    url: "https://example.com/files/" + file.name, // Replace with actual upload
    timestamp: Date.now()
  };

  try {
    const msgRef = push(dbRef(db, `messages/${currentChatId}`));
    await set(msgRef, msg);
  } catch (err) {
    console.error("Error sending file:", err);
  }

  fileInput.value = "";
});

// Message Menu Handlers
const msgReact = document.getElementById("msgReact");
const msgReply = document.getElementById("msgReply");
const msgForward = document.getElementById("msgForward");
const msgEdit = document.getElementById("msgEdit");
const msgDelete = document.getElementById("msgDelete");
const messageMenu = document.getElementById("messageMenu");
const emojiReactions = document.getElementById("emojiReactions");

msgReact.addEventListener("click", () => {
  const msgId = messageMenu.dataset.msgId;
  const rect = msgReact.getBoundingClientRect();
  
  emojiReactions.style.top = (rect.top - 60) + "px";
  emojiReactions.style.left = (rect.left - 100) + "px";
  emojiReactions.classList.add("active");
  messageMenu.classList.remove("active");
});

msgEdit.addEventListener("click", async () => {
  const msgId = messageMenu.dataset.msgId;
  const newText = prompt("Edit message:");
  
  if (newText && newText.trim()) {
    try {
      await update(dbRef(db, `messages/${currentChatId}/${msgId}`), {
        text: newText.trim(),
        edited: true
      });
    } catch (err) {
      console.error("Error editing message:", err);
    }
  }
  messageMenu.classList.remove("active");
});

msgDelete.addEventListener("click", async () => {
  const msgId = messageMenu.dataset.msgId;
  
  if (confirm("Delete this message?")) {
    try {
      await update(dbRef(db, `messages/${currentChatId}/${msgId}`), {
        deleted: true
      });
    } catch (err) {
      console.error("Error deleting message:", err);
    }
  }
  messageMenu.classList.remove("active");
});

msgReply.addEventListener("click", () => {
  const msgId = messageMenu.dataset.msgId;
  messageInput.value += `[Reply to message] `;
  messageInput.focus();
  messageMenu.classList.remove("active");
});

msgForward.addEventListener("click", () => {
  alert("Forward feature coming soon!");
  messageMenu.classList.remove("active");
});

// Emoji Reactions
document.querySelectorAll(".reaction-emoji").forEach(emoji => {
  emoji.addEventListener("click", async () => {
    const emojiChar = emoji.dataset.emoji;
    const msgId = messageMenu.dataset.msgId;
    
    await toggleReaction(msgId, emojiChar);
    emojiReactions.classList.remove("active");
  });
});

// Close menus on outside click
document.addEventListener("click", (e) => {
  if (!e.target.closest(".message-menu") && !e.target.closest(".emoji-reactions")) {
    messageMenu.classList.remove("active");
    emojiReactions.classList.remove("active");
  }
});

// Call Buttons
btnCall.addEventListener("click", () => {
  alert(`Voice call with ${currentChatUserData?.name || "User"} - Coming soon!`);
});

btnVideo.addEventListener("click", () => {
  alert(`Video call with ${currentChatUserData?.name || "User"} - Coming soon!`);
});

// Contact Info
btnInfo.addEventListener("click", () => {
  if (!currentChatUserData) return;

  document.getElementById("contactAvatar").src = 
    currentChatUserData.photoURL || "https://i.pravatar.cc/150?u=" + currentChatUserId;
  document.getElementById("contactName").textContent = currentChatUserData.name || currentChatUserData.username || "User";
  document.getElementById("contactUsername").textContent = "@" + (currentChatUserData.username || currentChatUserId.substring(0, 8));
  
  const statusText = currentChatUserData.online ? 
    "🟢 Online now" : 
    `Last seen ${timeAgo(currentChatUserData.lastSeen)}`;
  document.getElementById("contactStatus").textContent = statusText;

  contactModal.classList.add("active");
});

closeContact.addEventListener("click", () => {
  contactModal.classList.remove("active");
});

// Profile Menu
btnMenu.addEventListener("click", () => {
  profileModal.classList.add("active");
});

closeProfile.addEventListener("click", () => {
  profileModal.classList.remove("active");
});

// Logout
btnLogout.addEventListener("click", async () => {
  if (confirm("Are you sure you want to sign out?")) {
    try {
      await updateUserStatus(false);
      await signOut(auth);
      window.location.href = "index.html";
    } catch (err) {
      console.error("Error logging out:", err);
    }
  }
});

// Close Chat on Mobile
backBtn.addEventListener("click", () => {
  emptyChatState.style.display = "flex";
  chatArea.classList.remove("active");
  currentChatId = null;
  sidebar.classList.add("active");
});

// Mobile sidebar toggle
window.addEventListener("resize", () => {
  if (window.innerWidth > 860) {
    sidebar.classList.remove("active");
  }
});

// Close modals on Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    newChatModal.classList.remove("active");
    contactModal.classList.remove("active");
    profileModal.classList.remove("active");
  }
});

// Close modals when clicking outside
document.addEventListener("click", (e) => {
  if (e.target === newChatModal) newChatModal.classList.remove("active");
  if (e.target === contactModal) contactModal.classList.remove("active");
  if (e.target === profileModal) profileModal.classList.remove("active");
});

// Handle page close
window.addEventListener("beforeunload", async () => {
  if (currentUser) {
    await updateUserStatus(false).catch(() => {});
  }
});

console.log("Chat module loaded successfully");

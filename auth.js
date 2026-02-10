import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import {
  ref as dbRef,
  set
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

// DOM Elements
const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");
const authToggleBtns = document.querySelectorAll(".auth-toggle-btn");
const errorMsg = document.getElementById("errorMsg");
const successMsg = document.getElementById("successMsg");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const passwordToggles = document.querySelectorAll(".password-toggle");

// Check if user is already logged in
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.href = "chat.html";
  }
});

// Auth Toggle
authToggleBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode;
    
    // Update active button
    authToggleBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    // Toggle forms
    if (mode === "signup") {
      signupForm.classList.remove("hidden");
      loginForm.classList.add("hidden");
      authTitle.textContent = "Sign Up";
      authSubtitle.textContent = "Create an account to get started";
    } else {
      signupForm.classList.add("hidden");
      loginForm.classList.remove("hidden");
      authTitle.textContent = "Log In";
      authSubtitle.textContent = "Welcome back! Enter your details";
    }

    clearMessages();
  });
});

// Password Toggle
passwordToggles.forEach(btn => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    const field = btn.dataset.passwordField;
    const input = document.getElementById(field);
    const icon = btn.querySelector("i");

    if (input.type === "password") {
      input.type = "text";
      icon.classList.remove("fa-eye");
      icon.classList.add("fa-eye-slash");
    } else {
      input.type = "password";
      icon.classList.remove("fa-eye-slash");
      icon.classList.add("fa-eye");
    }
  });
});

// Profile Image Upload
const imagePreview = document.getElementById("imagePreview");
const signupProfile = document.getElementById("signupProfile");

imagePreview.addEventListener("click", () => signupProfile.click());

signupProfile.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (event) => {
      imagePreview.style.backgroundImage = `url('${event.target.result}')`;
      imagePreview.classList.add("has-image");
    };
    reader.readAsDataURL(file);
  }
});

// Cloudinary Upload Function
async function uploadToCloudinary(file) {
  const formData = new FormData();
  const uniqueId = "profile_" + Date.now();
  
  formData.append("file", file);
  formData.append("upload_preset", "dlqupdvke");
  formData.append("public_id", "ABK Chat Online/" + uniqueId);

  const response = await fetch("https://api.cloudinary.com/v1_1/dlqupdvke/image/upload", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    throw new Error("Image upload failed");
  }

  const data = await response.json();
  return data.secure_url;
}

// Show Error Message
function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.add("show");
  successMsg.classList.remove("show");
  setTimeout(() => {
    errorMsg.classList.remove("show");
  }, 5000);
}

// Show Success Message
function showSuccess(message) {
  successMsg.textContent = message;
  successMsg.classList.add("show");
  errorMsg.classList.remove("show");
  setTimeout(() => {
    successMsg.classList.remove("show");
  }, 5000);
}

// Clear Messages
function clearMessages() {
  errorMsg.classList.remove("show");
  successMsg.classList.remove("show");
}

// Validation
function validateSignup(name, username, email, password, confirmPassword) {
  if (!name || !username || !email || !password || !confirmPassword) {
    showError("All fields are required");
    return false;
  }

  if (name.length < 3) {
    showError("Name must be at least 3 characters");
    return false;
  }

  if (username.length < 3) {
    showError("Username must be at least 3 characters");
    return false;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError("Please enter a valid email");
    return false;
  }

  if (password.length < 8) {
    showError("Password must be at least 8 characters");
    return false;
  }

  if (password !== confirmPassword) {
    showError("Passwords do not match");
    return false;
  }

  if (!/[A-Z]/.test(password)) {
    showError("Password must contain at least one uppercase letter");
    return false;
  }

  if (!/[0-9]/.test(password)) {
    showError("Password must contain at least one number");
    return false;
  }

  return true;
}

function validateLogin(email, password) {
  if (!email || !password) {
    showError("Email and password are required");
    return false;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showError("Please enter a valid email");
    return false;
  }

  if (password.length < 8) {
    showError("Password must be at least 8 characters");
    return false;
  }

  return true;
}

// Sign Up Handler
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("signupName").value.trim();
  const username = document.getElementById("signupUsername").value.trim().toLowerCase();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value;
  const confirmPassword = document.getElementById("signupConfirmPassword").value;
  const termsCheckbox = document.getElementById("signupTerms");

  if (!termsCheckbox.checked) {
    showError("You must agree to the Terms & Conditions");
    return;
  }

  if (!validateSignup(name, username, email, password, confirmPassword)) {
    return;
  }

  const submitBtn = signupForm.querySelector(".submit-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const spinner = submitBtn.querySelector(".spinner");

  try {
    submitBtn.classList.add("loading");
    btnText.classList.add("hidden");
    spinner.classList.remove("hidden");

    // Create user account
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Upload profile image to Cloudinary
    let photoURL = "https://i.pravatar.cc/150?u=" + username;
    
    const profileImageFile = signupProfile.files[0];
    if (profileImageFile) {
      try {
        console.log("Uploading image:", profileImageFile.name);
        photoURL = await uploadToCloudinary(profileImageFile);
        console.log("Image uploaded successfully:", photoURL);
      } catch (uploadErr) {
        console.error("Image upload failed:", uploadErr);
        // Continue with default avatar if upload fails
      }
    } else {
      console.log("No image selected, using default avatar");
    }

    // Save user data to Realtime Database
    const userData = {
      uid: user.uid,
      name: name,
      username: username,
      email: email,
      photoURL: photoURL,
      createdAt: Date.now(),
      online: true,
      lastSeen: Date.now()
    };
    
    console.log("Saving user data:", userData);
    await set(dbRef(db, `users/${user.uid}`), userData);

    showSuccess("Account created successfully! Redirecting...");
    
    // Reset form and image preview
    signupForm.reset();
    imagePreview.style.backgroundImage = "";
    imagePreview.classList.remove("has-image");
    signupProfile.value = "";
    
    setTimeout(() => {
      window.location.href = "chat.html";
    }, 1500);

  } catch (error) {
    submitBtn.classList.remove("loading");
    btnText.classList.remove("hidden");
    spinner.classList.add("hidden");

    let errorMessage = "An error occurred. Please try again.";
    
    if (error.code === "auth/email-already-in-use") {
      errorMessage = "This email is already registered. Please log in.";
    } else if (error.code === "auth/weak-password") {
      errorMessage = "Password is too weak. Use uppercase, numbers, and special characters.";
    } else if (error.code === "auth/invalid-email") {
      errorMessage = "Invalid email address.";
    } else if (error.code === "auth/operation-not-allowed") {
      errorMessage = "Account creation is disabled. Please contact support.";
    }

    showError(errorMessage);
    console.error("Signup error:", error);
  }
});

// Login Handler
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;
  const rememberMe = document.getElementById("loginRemember").checked;

  if (!validateLogin(email, password)) {
    return;
  }

  const submitBtn = loginForm.querySelector(".submit-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const spinner = submitBtn.querySelector(".spinner");

  try {
    submitBtn.classList.add("loading");
    btnText.classList.add("hidden");
    spinner.classList.remove("hidden");

    await signInWithEmailAndPassword(auth, email, password);

    if (rememberMe) {
      localStorage.setItem("rememberEmail", email);
    } else {
      localStorage.removeItem("rememberEmail");
    }

    showSuccess("Logged in successfully! Redirecting...");
    
    setTimeout(() => {
      window.location.href = "chat.html";
    }, 1500);

  } catch (error) {
    submitBtn.classList.remove("loading");
    btnText.classList.remove("hidden");
    spinner.classList.add("hidden");

    let errorMessage = "An error occurred. Please try again.";
    
    if (error.code === "auth/user-not-found") {
      errorMessage = "No account found with this email.";
    } else if (error.code === "auth/wrong-password") {
      errorMessage = "Incorrect password. Please try again.";
    } else if (error.code === "auth/invalid-email") {
      errorMessage = "Invalid email address.";
    } else if (error.code === "auth/user-disabled") {
      errorMessage = "This account has been disabled.";
    }

    showError(errorMessage);
    console.error("Login error:", error);
  }
});

// Load remembered email
window.addEventListener("load", () => {
  const rememberEmail = localStorage.getItem("rememberEmail");
  if (rememberEmail) {
    document.getElementById("loginEmail").value = rememberEmail;
  }
});

console.log("Auth module loaded successfully");

const defaultEntries = [
      {
        id: 1,
        title: "Quiet Mornings and Unhurried Thoughts",
        body: "Sometimes the best ideas don't arrive when we force them. They show up when the room is still, the kettle is just starting to sing, and we give ourselves permission to write without an audience.",
        author: "You",
        date: "Sample Public Piece",
        visibility: "public",
        saved: true,
        resonated: false
      },
      {
        id: 2,
        title: "Note to Self: Let It Be Messy",
        body: "Not every draft needs to be polished. Some pages are only meant to hold what I feel today so I can walk away a little lighter.",
        author: "You",
        date: "Sample Private Journal",
        visibility: "private",
        saved: false,
        resonated: false
      }
    ];

    let entries = JSON.parse(localStorage.getItem("oint_entries")) || defaultEntries;
    let currentView = "home";
    let selectedPrivacy = "private";
    let editingId = null;
    let darkMode = localStorage.getItem("oint_dark_mode") === "true";
    const TAGS = ["All", "Reflection", "Poetry", "Gratitude", "Draft"];
    let searchQuery = "";
    let selectedTag = "All";
    const DRAFT_KEY = "oint_draft_v1";
    let focusMode = false;
    let draftTimer = null;
    const PROFILE_KEY = "oint_profile_v1";
    let profileEditing = false;
    let pendingAvatar = null;
    let profileData = JSON.parse(localStorage.getItem(PROFILE_KEY)) || {
      name: "Oint Writer",
      handle: "@writer",
      bio: "Personal Space & Public Portfolio",
      avatar: "",
      subscribers: 12,
      subscribed: false
    };

    function handleAvatarUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(e) {
        pendingAvatar = e.target.result;
        const preview = document.getElementById("avatarPreview");
        if (preview) {
          preview.innerHTML = `<img src="${pendingAvatar}" alt="Profile picture" />`;
        }
      };
      reader.readAsDataURL(file);
    }

    function removeAvatar() {
      pendingAvatar = "";
      const initial = (profileData.name || "O").charAt(0).toUpperCase();
      const preview = document.getElementById("avatarPreview");
      if (preview) preview.textContent = initial;
    }

    function toggleSubscribe() {
      profileData.subscribed = !profileData.subscribed;
      profileData.subscribers = Math.max(
        0,
        (profileData.subscribers || 0) + (profileData.subscribed ? 1 : -1)
      );
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profileData));
      render();
    }

    function toggleProfileLike(id) {
      const item = entries.find(e => e.id === id);
      if (!item) return;
      item.resonated = !item.resonated;
      item.likes = Math.max(0, (item.likes || 0) + (item.resonated ? 1 : -1));
      persist();
      render();
    }

    function shareArticle(id) {
      const item = entries.find(e => e.id === id);
      if (!item) return;
      item.shares = (item.shares || 0) + 1;
      persist();

      const shareText = `${item.title}\n\n${item.body}\n\n— ${profileData.name} (${profileData.handle}) on Oint`;
      if (navigator.share) {
        navigator.share({ title: item.title, text: shareText }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText).catch(() => {});
        alert("Article copied so you can share it anywhere!");
      }
      render();
    }
    
    function toggleReshare(id) {
      const item = entries.find(e => e.id === id);
      if (!item) return;
      item.reshared = !item.reshared;
      item.shares = Math.max(0, (item.shares || 0) + (item.reshared ? 1 : -1));
      persist();
      render();
    }

    function shareArticle(id) {
      const item = entries.find(e => e.id === id);
      if (!item) return;
      if (!item.reshared) {
        item.reshared = true;
        item.shares = (item.shares || 0) + 1;
        persist();
      }

      const shareText = `${item.title}\n\n${item.body}\n\n— Reshared by ${profileData.name} (${profileData.handle}) on Oint`;
      if (navigator.share) {
        navigator.share({ title: item.title, text: shareText }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText).catch(() => {});
      }
      render();
    }

    function saveProfile() {
      const nameInput = document.getElementById("profileNameInput");
      const handleInput = document.getElementById("profileHandleInput");
      const bioInput = document.getElementById("profileBioInput");

      profileData = {
        ...profileData,
        name: (nameInput ? nameInput.value.trim() : "") || "Oint Writer",
        handle: (handleInput ? handleInput.value.trim() : "") || "@writer",
        bio: (bioInput ? bioInput.value.trim() : "") || "Personal Space & Public Portfolio",
        avatar: pendingAvatar !== null ? pendingAvatar : (profileData.avatar || "")
      };
      pendingAvatar = null;
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profileData));
      profileEditing = false;
      render();
    }

            let profileTab = "published";

    function renderProfileView() {
      const publicEntries = entries.filter(e => e.visibility === "public");
      const resharedEntries = entries.filter(e => e.reshared);
      const privateCount = entries.filter(e => e.visibility === "private").length;
      const savedCount = entries.filter(e => e.saved).length;
      const initial = (profileData.name || "O").charAt(0).toUpperCase();
      const avatarHtml = profileData.avatar
        ? `<img src="${profileData.avatar}" alt="Profile picture" />`
        : escapeHtml(initial);

      const statsHtml = `
        <div class="profile-stats">
          <div class="stat-box">
            <div class="stat-num">${publicEntries.length}</div>
            <div class="stat-label">Published</div>
          </div>
          <div class="stat-box">
            <div class="stat-num">${privateCount}</div>
            <div class="stat-label">Journals</div>
          </div>
          <div class="stat-box">
            <div class="stat-num">${savedCount}</div>
            <div class="stat-label">Saved</div>
          </div>
        </div>
      `;

      if (profileEditing) {
        const editAvatarHtml = (pendingAvatar !== null ? pendingAvatar : profileData.avatar)
          ? `<img src="${pendingAvatar !== null ? pendingAvatar : profileData.avatar}" alt="Preview" />`
          : escapeHtml(initial);

        return `
          <div class="section-title">Edit Profile</div>
          <div class="profile-card">
            <div class="profile-top">
              <div class="profile-info">
                <label class="avatar-upload-label">
                  <span>Change Photo</span>
                  <input type="file" accept="image/*" style="display:none;" onchange="handleAvatarUpload(event)" />
                </label>
                <button type="button" class="btn-ghost" style="text-align:left; font-size:12.5px; padding:2px 0;" onclick="removeAvatar()">Remove photo</button>
              </div>
              <div class="profile-avatar" id="avatarPreview">${editAvatarHtml}</div>
            </div>
            <input id="profileNameInput" class="profile-input" type="text" value="${escapeHtml(profileData.name)}" placeholder="Display name" />
            <input id="profileHandleInput" class="profile-input" type="text" value="${escapeHtml(profileData.handle)}" placeholder="@handle" />
            <textarea id="profileBioInput" class="profile-textarea" placeholder="Short bio...">${escapeHtml(profileData.bio)}</textarea>
            <div class="profile-actions">
              <button class="btn-ghost" onclick="pendingAvatar = null; profileEditing = false; render();">Cancel</button>
              <button class="btn-primary" onclick="saveProfile()">Save Profile</button>
            </div>
          </div>
        `;
      }

      const renderArticleGroup = (list, emptyText, isReshareGroup) => {
        if (!list.length) {
          return `<div class="empty-state">${emptyText}</div>`;
        }
        return list.map(e => {
          const likesCount = e.likes !== undefined ? e.likes : (e.resonated ? 1 : 0);
          const commentsCount = e.comments || 0;
          const sharesCount = e.shares || 0;
          return `
            <article class="pub-article-card">
              <div class="card-header">
                <span class="card-tag">${escapeHtml(e.tag || "Reflection")}</span>
                <span class="card-meta">${isReshareGroup ? "Reshared · " : ""}${e.date}</span>
              </div>
              <h3 class="card-title">${escapeHtml(e.title)}</h3>
              <p class="card-body">${escapeHtml(e.body)}</p>
              <div class="pub-metrics">
                <div class="metric-group">
                  <button class="metric-btn ${e.resonated ? 'active' : ''}" onclick="toggleProfileLike(${e.id})">
                    ${e.resonated ? '♥' : '♡'} ${likesCount}
                  </button>
                  <span>💬 ${commentsCount}</span>
                  <span>↗ ${sharesCount}</span>
                </div>
                <button class="metric-btn ${e.reshared ? 'active' : ''}" onclick="toggleReshare(${e.id})">
                  ${e.reshared ? 'Reshared' : 'Reshare'}
                </button>
              </div>
            </article>
          `;
        }).join("");
      };

      const tabsHtml = `
        <div class="profile-tabs" role="tablist">
          <button type="button" class="profile-tab-btn ${profileTab === "published" ? "active" : ""}" onclick="profileTab = 'published'; render();">
            Published (${publicEntries.length})
          </button>
          <button type="button" class="profile-tab-btn ${profileTab === "reshares" ? "active" : ""}" onclick="profileTab = 'reshares'; render();">
            Reshares (${resharedEntries.length})
          </button>
        </div>
      `;

      const activeTabContent = profileTab === "reshares"
        ? renderArticleGroup(resharedEntries, "No reshares yet. Tap Reshare on any piece to feature it here.", true)
        : renderArticleGroup(publicEntries, "No published articles yet. Share a piece to the Home feed and it will appear here.", false);

      return `
        <div class="section-title">Profile</div>
        <div class="profile-card">
          <div class="profile-top">
            <div class="profile-info">
              <h3 class="card-title" style="margin-bottom:0;">${escapeHtml(profileData.name)}</h3>
              <div class="card-meta">${escapeHtml(profileData.handle)}</div>
              <p class="card-body" style="margin-top:6px;">${escapeHtml(profileData.bio)}</p>
            </div>
            <div class="profile-avatar">${avatarHtml}</div>
          </div>

          <div class="profile-subscribers">
            <span><strong>${profileData.subscribers || 0}</strong> Subscribers</span>
            <button class="sub-btn ${profileData.subscribed ? 'subscribed' : ''}" onclick="toggleSubscribe()">
              ${profileData.subscribed ? 'Subscribed' : 'Subscribe'}
            </button>
          </div>

          ${statsHtml}

          <div class="profile-actions">
            <button class="btn-primary" onclick="profileEditing = true; render();">Edit Profile</button>
          </div>
        </div>

        ${tabsHtml}
        ${activeTabContent}
      `;
    }

    function updateWordCount() {
      const text = document.getElementById("entryBody").value.trim();
      const words = text ? text.split(/\s+/).length : 0;
      const status = document.getElementById("draftStatus");
      if (status) {
        status.textContent = `${words} ${words === 1 ? "word" : "words"} · Auto-saved`;
      }
    }

    function saveDraftNow() {
      if (editingId) return;
      const draft = {
        title: document.getElementById("entryTitle").value,
        body: document.getElementById("entryBody").value,
        tag: document.getElementById("entryTag").value,
        visibility: selectedPrivacy
      };
      if (!draft.title.trim() && !draft.body.trim()) {
        localStorage.removeItem(DRAFT_KEY);
      } else {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      }
      updateWordCount();
    }

    function scheduleDraftSave() {
      updateWordCount();
      clearTimeout(draftTimer);
      draftTimer = setTimeout(saveDraftNow, 350);
    }

    function restoreDraftIfAny() {
      if (editingId) return;
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      try {
        const draft = JSON.parse(raw);
        document.getElementById("entryTitle").value = draft.title || "";
        document.getElementById("entryBody").value = draft.body || "";
        document.getElementById("entryTag").value = draft.tag || "Reflection";
        setPrivacy(draft.visibility === "public" ? "public" : "private");
      } catch (_) {}
    }

    function toggleFocusMode() {
      focusMode = !focusMode;
      document.querySelector(".editor-sheet").classList.toggle("focus-mode", focusMode);
      const btn = document.getElementById("focusToggleBtn");
      if (btn) btn.textContent = focusMode ? "Exit Focus" : "Focus Mode";
    }

    function persist() {
      localStorage.setItem("oint_entries", JSON.stringify(entries));
    }

    function applyTheme() {
      document.body.classList.toggle("dark-mode", darkMode);
      const btn = document.getElementById("themeToggleBtn");
      if (btn) btn.textContent = darkMode ? "☀️ Light Mode" : "🌙 Dark Mode";
    }

    function toggleDarkMode() {
      darkMode = !darkMode;
      localStorage.setItem("oint_dark_mode", darkMode);
      applyTheme();
      menuDropdown.classList.remove("open");
    }

    const menuBtn = document.getElementById("menuBtn");
    const menuDropdown = document.getElementById("menuDropdown");
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      menuDropdown.classList.toggle("open");
    });

    document.addEventListener("click", () => {
      menuDropdown.classList.remove("open");
      document.querySelectorAll(".card-dropdown.open").forEach(d => d.classList.remove("open"));
    });

    function switchView(view) {
      currentView = view;
      menuDropdown.classList.remove("open");
      document.querySelectorAll(".nav-item").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.view === view);
      });
      render();
    }

        function openEditor() {
      document.getElementById("editorOverlay").classList.add("open");
      if (!editingId) restoreDraftIfAny();
      updateWordCount();
      document.getElementById("entryTitle").focus();
    }

    function closeEditor() {
      editingId = null;
      document.getElementById("entryTitle").value = "";
      document.getElementById("entryBody").value = "";
      document.getElementById("entryTag").value = "Reflection";
      document.getElementById("editorOverlay").classList.remove("open");
      focusMode = false;
      document.querySelector(".editor-sheet").classList.remove("focus-mode");
      const focusBtn = document.getElementById("focusToggleBtn");
      if (focusBtn) focusBtn.textContent = "Focus Mode";
    }

    function setPrivacy(mode) {
      selectedPrivacy = mode;
      document.getElementById("togglePrivate").className =
        "privacy-option" + (mode === "private" ? " selected-private" : "");
      document.getElementById("togglePublic").className =
        "privacy-option" + (mode === "public" ? " selected-public" : "");
    }

    function saveEntry() {
      const title = document.getElementById("entryTitle").value.trim() || "Untitled Entry";
      const body = document.getElementById("entryBody").value.trim();
      const tag = document.getElementById("entryTag").value || "Reflection";
      if (!body) return;

      if (editingId) {
        const item = entries.find(e => e.id === editingId);
        if (item) {
          item.title = title;
          item.body = body;
          item.tag = tag;
          item.visibility = selectedPrivacy;
        }
      } else {
        entries.unshift({
          id: Date.now(),
          title,
          body,
          tag,
          author: "You",
          date: new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
          visibility: selectedPrivacy,
          saved: false,
          resonated: false
        });
      }

      persist();
      const targetView = selectedPrivacy === "public" ? "home" : "journals";
      if (!editingId) localStorage.removeItem(DRAFT_KEY);
      closeEditor();
      switchView(targetView);
    }

    function toggleCardMenu(event, id) {
      event.stopPropagation();
      const target = document.getElementById(`card-menu-${id}`);
      const wasOpen = target.classList.contains("open");
      document.querySelectorAll(".card-dropdown.open").forEach(d => d.classList.remove("open"));
      if (!wasOpen) target.classList.add("open");
    }

    function editEntry(id) {
      const item = entries.find(e => e.id === id);
      if (!item) return;
      editingId = id;
      document.getElementById("entryTitle").value = item.title;
      document.getElementById("entryBody").value = item.body;
      document.getElementById("entryTag").value = item.tag || "Reflection";
      setPrivacy(item.visibility);
      openEditor();
    }

    function copyEntry(id) {
      const item = entries.find(e => e.id === id);
      if (!item) return;
      navigator.clipboard.writeText(`${item.title}\n\n${item.body}`);
      document.querySelectorAll(".card-dropdown.open").forEach(d => d.classList.remove("open"));
    }

    function deleteEntry(id) {
      entries = entries.filter(e => e.id !== id);
      persist();
      render();
    }

    function toggleSave(id) {
      const item = entries.find(e => e.id === id);
      if (item) {
        item.saved = !item.saved;
        persist();
        render();
      }
    }

    function toggleResonate(id) {
      const item = entries.find(e => e.id === id);
      if (item) {
        item.resonated = !item.resonated;
        persist();
        render();
      }
    }

    function toggleVisibility(id) {
      const item = entries.find(e => e.id === id);
      if (item) {
        item.visibility = item.visibility === "public" ? "private" : "public";
        persist();
        render();
      }
    }

    function escapeHtml(text) {
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    }
    
    function renderFilterBar() {
      return `
        <div class="filter-bar">
          <input
            type="search"
            class="search-input"
            placeholder="Search titles or words..."
            value="${escapeHtml(searchQuery)}"
            oninput="searchQuery = this.value; render();"
          />
          <div class="tag-row">
            ${TAGS.map(t => `
              <button
                class="tag-chip ${selectedTag === t ? 'active' : ''}"
                onclick="selectedTag = '${t}'; render();"
              >${t}</button>
            `).join("")}
          </div>
        </div>
      `;
    }

    function filterEntries(list) {
      const q = searchQuery.trim().toLowerCase();
      return list.filter(e => {
        const tagMatch = selectedTag === "All" || (e.tag || "Reflection") === selectedTag;
        const textMatch = !q ||
          e.title.toLowerCase().includes(q) ||
          e.body.toLowerCase().includes(q) ||
          (e.tag || "").toLowerCase().includes(q);
        return tagMatch && textMatch;
      });
    }

        function renderCard(e) {
      const isPublic = e.visibility === "public";
      return `
        <article class="card">
          <div class="card-header">
                        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <span class="badge ${isPublic ? 'badge-public' : 'badge-private'}">
                ${isPublic ? 'Public' : 'Private Journal'}
              </span>
              <span class="card-tag">${escapeHtml(e.tag || "Reflection")}</span>
            </div>
            <div class="card-header-right">
              <span class="card-meta">${e.date}</span>
              <button class="card-menu-btn" onclick="toggleCardMenu(event, ${e.id})" aria-label="More options">⋮</button>
              <div class="card-dropdown" id="card-menu-${e.id}">
                <button onclick="toggleVisibility(${e.id})">
                  ${isPublic ? '🔒 Move to Journal' : '🌿 Share Publicly'}
                </button>
                <button onclick="editEntry(${e.id})">✎ Edit</button>
                <button onclick="copyEntry(${e.id})">⎘ Copy Text</button>
                <button class="danger" onclick="deleteEntry(${e.id})">🗑 Delete</button>
              </div>
            </div>
          </div>
          <h3 class="card-title">${escapeHtml(e.title)}</h3>
          <p class="card-body">${escapeHtml(e.body)}</p>
          <div class="card-actions">
            <div>
              ${isPublic ? `
                <button class="action-btn ${e.resonated ? 'active' : ''}" onclick="toggleResonate(${e.id})">
                  ${e.resonated ? '✦ Resonated' : '✧ Resonate'}
                </button>
              ` : ''}
            </div>
            <button class="action-btn ${e.saved ? 'active' : ''}" onclick="toggleSave(${e.id})">
              ${e.saved ? '🔖 Saved' : '📑 Save'}
            </button>
          </div>
        </article>
      `;
    }

      function render() {
      const main = document.getElementById("mainContent");

      if (currentView === "home") {
        const publicEntries = filterEntries(entries.filter(e => e.visibility === "public"));
        main.innerHTML = `<div class="section-title">Public Feed</div>` + renderFilterBar() +
          (publicEntries.length ? publicEntries.map(renderCard).join("") :
          `<div class="empty-state">No public pieces match your search or tag.</div>`);
      } else if (currentView === "journals") {
        const privateEntries = filterEntries(entries.filter(e => e.visibility === "private"));
        main.innerHTML = `<div class="section-title">Your Private Journals</div>` + renderFilterBar() +
          (privateEntries.length ? privateEntries.map(renderCard).join("") :
          `<div class="empty-state">No private journal entries match your search or tag.</div>`);
      } else if (currentView === "saved") {
        const savedEntries = filterEntries(entries.filter(e => e.saved));
        main.innerHTML = `<div class="section-title">Saved Articles</div>` + renderFilterBar() +
          (savedEntries.length ? savedEntries.map(renderCard).join("") :
          `<div class="empty-state">No saved articles match your search or tag.</div>`);
      } else if (currentView === "messages") {
        main.innerHTML = `<div class="section-title">Messages</div><div class="empty-state">Your quiet inbox will appear here once accounts are connected.</div>`;
      } else if (currentView === "activities") {
        const resonatedCount = entries.filter(e => e.resonated).length;
        main.innerHTML = `<div class="section-title">Activities</div><div class="card"><p class="card-body">Public: <strong>${entries.filter(e => e.visibility === 'public').length}</strong> · Private: <strong>${entries.filter(e => e.visibility === 'private').length}</strong> · Resonated: <strong>${resonatedCount}</strong></p></div>`;
      } else if (currentView === "profile") {
        main.innerHTML = renderProfileView();
      }
    }

    applyTheme();
    render();
        document.getElementById("entryTitle").addEventListener("input", scheduleDraftSave);
    document.getElementById("entryBody").addEventListener("input", scheduleDraftSave);
    document.getElementById("entryTag").addEventListener("change", scheduleDraftSave);
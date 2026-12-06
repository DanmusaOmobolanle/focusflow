import "./App.css";
import { useState, useEffect, useRef } from "react";

const initialTasks = [
  {
    id: 1,
    title: "Complete portfolio homepage",
    category: "Personal project",
    completed: false,
  },
  {
    id: 2,
    title: "Read 10 pages of a book",
    category: "Personal development",
    completed: false,
  },
];

function App() {
  const [tasks, setTasks] = useState(() => {
    const savedTasks = localStorage.getItem("tasks");

    return savedTasks ? JSON.parse(savedTasks) : initialTasks;
  });
  const [newTask, setNewTask] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [newCategory, setNewCategory] = useState("Personal");
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activePage, setActivePage] = useState("dashboard");
  const notifiedTasks = useRef(
    new Set(JSON.parse(localStorage.getItem("notifiedTasks") || "[]")),
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    const savedPreference = localStorage.getItem("notificationsEnabled");
    return savedPreference === "true";
  });
  const today = new Date().toISOString().split("T")[0];
  const totalTasks = tasks.length;

  const completed = tasks.filter((task) => task.completed).length;
  const pending = totalTasks - completed;
  const addTask = () => {
    if (!newTask.trim()) {
      return;
    }
    const newTaskItem = {
      id: Date.now(),
      title: newTask.trim(),
      category: newCategory,
      completed: false,
      dueDate: newDueDate,
    };
    setTasks([...tasks, newTaskItem]);
    setNewTask("");
    setNewDueDate("");
  };
  const startEditing = (task) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDueDate(task.dueDate || "");
    setEditCategory(task.category || "");
  };

  const deleteTask = (id) => {
    const updatedTasks = tasks.filter((task) => task.id !== id);

    setTasks(updatedTasks);
  };
  const editTask = (id, newTitle, newDueDate, newCategory) => {
    const updatedTasks = tasks.map((item) =>
      item.id === id
        ? {
            ...item,
            title: newTitle,
            dueDate: newDueDate,
            category: newCategory,
          }
        : item,
    );

    setTasks(updatedTasks);
  };

  const filteredTasks = tasks.filter((task) => {
    if (filter === "completed") {
      return task.completed;
    }

    if (filter === "pending") {
      return !task.completed;
    }

    return true;
  });
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;

    return new Date(a.dueDate) - new Date(b.dueDate);
  });
  const searchedTasks = sortedTasks.filter((task) =>
    task.title.toLowerCase().includes(searchTerm.toLowerCase()),
  );
  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);
  useEffect(() => {
    localStorage.setItem("notificationsEnabled", notificationsEnabled);
  }, [notificationsEnabled]);
  const isOverdue = (task) => {
    if (!task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    const currentDate = new Date(today);
    return dueDate < currentDate && !task.completed;
  };
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = tomorrowDate.toISOString().split("T")[0];
  const isDueTomorrow = (task) => {
    if (!task.dueDate) return false;

    return task.dueDate === tomorrow && !task.completed;
  };
  const isDueToday = (task) => {
    if (!task.dueDate) return false;

    return task.dueDate === today && !task.completed;
  };

  useEffect(() => {
    const checkTasks = () => {
      if (!notificationsEnabled || Notification.permission !== "granted") {
        return;
      }
      const today = new Date().toISOString().split("T")[0];

      const tomorrowDate = new Date();
      tomorrowDate.setDate(tomorrowDate.getDate() + 1);
      const tomorrow = tomorrowDate.toISOString().split("T")[0];

      tasks.forEach((task) => {
        if (!task.dueDate || task.completed) {
          return;
        }

        let reminderMessage = "";
        let reminderType = "";

        if (task.dueDate < today) {
          reminderType = "overdue";
          reminderMessage = `Your task "${task.title}" is overdue!`;
        } else if (task.dueDate === today) {
          reminderType = "today";
          reminderMessage = `Your task "${task.title}" is due today!`;
        } else if (task.dueDate === tomorrow) {
          reminderType = "tomorrow";
          reminderMessage = `Your task "${task.title}" is due tomorrow!`;
        }

        if (!reminderType) {
          return;
        }

        const notificationKey = `${task.id}-${reminderType}`;

        if (!notifiedTasks.current.has(notificationKey)) {
          notifiedTasks.current.add(notificationKey);

          localStorage.setItem(
            "notifiedTasks",
            JSON.stringify([...notifiedTasks.current]),
          );

          new Notification("FocusFlow", {
            body: reminderMessage,
          });
        }
      });
    };
    checkTasks();

    const timer = setInterval(checkTasks, 60000);

    return () => clearInterval(timer);
  }, [tasks, notificationsEnabled]);

  const enableNotifications = async () => {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setNotificationsEnabled(true);
      new Notification("FocusFlow", {
        body: "Notifications enabled successfully!",
      });
    } else if (permission === "denied") {
      alert(
        "Notifications are blocked. Please enable them in your browser settings.",
      );
    }
  };
  const disableNotifications = () => {
    setNotificationsEnabled(false);

    if (Notification.permission === "granted") {
      new Notification("FocusFlow", {
        body: "Notifications have been disabled.",
      });
    }
  };
  return (
    <>
      <div className="app-container">
        <div className="sidebar">
          <h2>FocusFlow</h2>
          <nav>
            <a
              href="#dashboard"
              className={activePage === "dashboard" ? "active" : ""}
              onClick={() => setActivePage("dashboard")}
            >
              Dashboard
            </a>

            <a
              href="#my-tasks"
              className={activePage === "tasks" ? "active" : ""}
              onClick={() => setActivePage("tasks")}
            >
              My Tasks
            </a>

            <a
              href="#settings"
              className={activePage === "settings" ? "active" : ""}
              onClick={() => setActivePage("settings")}
            >
              Settings
            </a>
          </nav>
        </div>

        <div className="main-content">
          {activePage === "dashboard" && (
            <>
              <div className="dashboard-header">
                <h1>Your day, your pace.</h1>
                <p>Make room for what matters.</p>
              </div>

              <div className="overview">
                <h2>Today's Overview</h2>

                <div className="stats-container">
                  <div className="stat-card">
                    <h3>{totalTasks}</h3>
                    <p>Total tasks</p>
                  </div>

                  <div className="stat-card">
                    <h3>{completed}</h3>
                    <p>Completed</p>
                  </div>

                  <div className="stat-card">
                    <h3>{pending}</h3>
                    <p>Pending</p>
                  </div>
                </div>
              </div>
            </>
          )}
          {activePage === "tasks" && (
            <div className="tasks-section">
              <h2>My Tasks</h2>
              <div className="task-filters">
                <button
                  className={filter === "all" ? "active" : ""}
                  onClick={() => setFilter("all")}
                >
                  All
                </button>
                <button
                  className={filter === "pending" ? "active" : ""}
                  onClick={() => setFilter("pending")}
                >
                  Pending
                </button>
                <button
                  className={filter === "completed" ? "active" : ""}
                  onClick={() => setFilter("completed")}
                >
                  Completed
                </button>
              </div>
              <div className="search-container">
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />

                <button onClick={() => setSearchTerm("")}>Clear Search</button>
              </div>
              <div className="add-task">
                <input
                  type="text"
                  placeholder="What needs to get done?"
                  value={newTask}
                  onChange={(event) => setNewTask(event.target.value)}
                />
                <select
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                >
                  <option value="Personal">Personal</option>
                  <option value="Work">Work</option>
                  <option value="Learning">Learning</option>
                  <option value="Health">Health</option>
                  <option value="Other">Other</option>
                </select>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(event) => setNewDueDate(event.target.value)}
                />
                <button onClick={addTask}>Add Task</button>
              </div>

              <div className="task-list">
                {filteredTasks.length === 0 ? (
                  <p>
                    {tasks.length === 0
                      ? "No tasks yet. Ready to make room for what matters?"
                      : filter === "completed"
                        ? "Nothing completed just yet. One step at a time!"
                        : "You're all caught up. Lovely work!"}
                  </p>
                ) : (
                  searchedTasks.map((task) => (
                    <div className="task-item" key={task.id}>
                      <div className="task-details">
                        {editingId === task.id ? (
                          <>
                            <div className="edit-controls">
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(event) =>
                                  setEditTitle(event.target.value)
                                }
                              />
                              <select
                                value={editCategory}
                                onChange={(event) =>
                                  setEditCategory(event.target.value)
                                }
                              >
                                <option value="Personal">Personal</option>
                                <option value="Work">Work</option>
                                <option value="Learning">Learning</option>
                                <option value="Health">Health</option>
                                <option value="Other">Other</option>
                              </select>
                              <input
                                type="date"
                                value={editDueDate}
                                onChange={(event) =>
                                  setEditDueDate(event.target.value)
                                }
                              />

                              <button
                                onClick={() => {
                                  editTask(
                                    task.id,
                                    editTitle,
                                    editDueDate,
                                    editCategory,
                                  );
                                  setEditingId(null);
                                  setEditTitle("");
                                  setEditDueDate("");
                                }}
                              >
                                Save
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <h3 className={task.completed ? "completed" : ""}>
                              {task.title}
                            </h3>
                            <button onClick={() => startEditing(task)}>
                              Edit
                            </button>
                          </>
                        )}
                        <p>{task.category}</p>
                        {task.dueDate && <p>Due: {task.dueDate}</p>}
                        {isOverdue(task) && <p className="overdue">Overdue</p>}
                        {isDueTomorrow(task) && (
                          <p className="due-tomorrow">Due tomorrow</p>
                        )}
                        {isDueToday(task) && (
                          <p className="due-today">Due today</p>
                        )}
                        <button onClick={() => deleteTask(task.id)}>
                          Delete
                        </button>
                      </div>

                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={(event) => {
                          const isChecked = event.target.checked;
                          setTasks(
                            tasks.map((item) =>
                              item.id === task.id
                                ? { ...item, completed: isChecked }
                                : item,
                            ),
                          );
                        }}
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
          {activePage === "settings" && (
            <div id="settings" className="settings-section">
              <h2>Settings</h2>

              <button
                onClick={
                  notificationsEnabled
                    ? disableNotifications
                    : enableNotifications
                }
              >
                {notificationsEnabled
                  ? "Disable Notifications"
                  : "Enable Notifications"}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default App;

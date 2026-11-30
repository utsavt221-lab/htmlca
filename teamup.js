"use strict";

// Find an HTML element using its id, for example byId("matchSkill").
function byId(id) {
    return document.getElementById(id);
}

// Matching: changing the dropdown displays the creator from the selected option.
const matchSkill = byId("matchSkill");
function showMatch() {
    document.querySelector("#matchResult mark").textContent = "Best match: " + matchSkill.value;
}
matchSkill.addEventListener("change", showMatch);
showMatch();

// Keep demo entries through a refresh in the same tab.
const storageKey = "teamup-studio-demo-v1";
const demo = {
    profile: null, availability: null, projects: [], requests: [],
    messages: [], reports: [], decisions: {}
};
const storageNotice = "This browser keeps demo entries on screen until you refresh.";
try {
    Object.assign(demo, JSON.parse(sessionStorage.getItem(storageKey)));
} catch {
    byId("demoNote").textContent = storageNotice;
}

function saveDemo() {
    try {
        sessionStorage.setItem(storageKey, JSON.stringify(demo));
    } catch {
        byId("demoNote").textContent = storageNotice;
    }
}

// Each form reads its fields and changes the page without reloading.
function onFormSubmit(formId, handleFields) {
    const form = byId(formId);
    form.addEventListener("submit", function (event) {
        event.preventDefault();
        for (const input of form.querySelectorAll('input[type="text"], input[type="tel"]')) {
            input.value = input.value.trim();
        }
        if (!form.reportValidity()) return;
        const fields = Object.fromEntries(new FormData(form));
        handleFields(fields, form);
        saveDemo();
    });
}

function fillForm(formId, fields) {
    const form = byId(formId);
    for (const [name, value] of Object.entries(fields)) {
        form.elements.namedItem(name).value = value;
    }
}

// Profile: the same card is updated every time you save your details.
function showProfile(profile) {
    const role = byId("prole").selectedOptions[0].textContent;
    const lookingFor = {
        team: "Looking for a team",
        members: "Looking for members",
        both: "Looking for a team and members"
    };
    byId("myName").textContent = profile.pname;
    byId("myRoleCity").textContent = [role, profile.pcity].filter(Boolean).join(" · ");
    byId("myLooking").textContent = lookingFor[profile.looking] || "";
    byId("myProfile").hidden = false;
}

onFormSubmit("profileForm", function (profile) {
    demo.profile = profile;
    showProfile(profile);
    byId("profileFeedback").textContent = "Your profile card is updated.";
});

function showAvailability(availability) {
    const unit = Number(availability.hours) === 1 ? " hour" : " hours";
    const summary = availability.avail + " · " + availability.hours + unit + " per week";
    byId("availabilitySummary").textContent = summary;
    byId("myAvailability").textContent = summary;
}
onFormSubmit("availabilityForm", function (availability) {
    demo.availability = availability;
    showAvailability(availability);
});

// A table cell can show a title and a smaller optional description.
function addDetailCell(row, title, description) {
    const cell = row.insertCell();
    cell.textContent = title;
    if (description) {
        const detail = document.createElement("small");
        detail.textContent = description;
        cell.append(document.createElement("br"), detail);
    }
}

// Publishing a project adds it to both the table and the request dropdown.
const projectSelect = byId("rproject");
const rupees = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2
});

function showProject(project, index) {
    const row = byId("projectRows").insertRow();
    addDetailCell(row, project.ptitle, project.pdesc);
    row.insertCell().textContent = project.pneed || "Not specified";
    row.insertCell().textContent = project.pbudget === "" ? "Not specified" : rupees.format(project.pbudget);

    // A separate ID lets two projects have the same title.
    const projectId = "project-" + index;
    const join = document.createElement("a");
    join.href = "#requestForm";
    join.textContent = "Join";
    join.dataset.project = projectId;
    row.insertCell().append(join);
    projectSelect.add(new Option(project.ptitle, projectId));
}
onFormSubmit("projectForm", function (project, form) {
    demo.projects.push(project);
    showProject(project, demo.projects.length - 1);
    form.reset();
    byId("projectFeedback").textContent = "Added “" + project.ptitle + "” to Open projects.";
});

// The link jumps to the form. JavaScript selects the project you clicked.
byId("projectRows").addEventListener("click", function (event) {
    const join = event.target.closest("a[data-project]");
    if (join) projectSelect.value = join.dataset.project;
});

function showRequest(request) {
    const item = document.createElement("li");
    item.textContent = request.project + " — " + request.message + " (Pending)";
    byId("outbox").hidden = false;
    byId("sentRequests").append(item);
}
onFormSubmit("requestForm", function (fields) {
    const request = {project: projectSelect.selectedOptions[0].textContent, message: fields.rmsg};
    demo.requests.push(request);
    showRequest(request);
    byId("rmsg").value = "";
});

// Messages are added as text to this tab's conversation.
function showMessage(message) {
    byId("messageLog").append("\nYou to " + message.to + ": " + message.msg);
}
onFormSubmit("messageForm", function (message) {
    demo.messages.push(message);
    showMessage(message);
    byId("msg").value = "";
});

// Reporting: add the submitted item to the existing moderation queue.
function actionButton(label, result) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.result = result;
    return button;
}
function showReport(report, index) {
    const number = 103 + index;  // The two example reports are 101 and 102.
    const row = byId("reportRows").insertRow();
    row.id = "report" + number;
    row.insertCell().textContent = number;
    addDetailCell(row, report.rlink, report.rdetail);
    row.insertCell().textContent = report.rtype;
    row.insertCell().textContent = "Open";
    row.insertCell().append(actionButton("Resolve", "Resolved"), " ", actionButton("Dismiss", "Dismissed"));
}
onFormSubmit("reportForm", function (report, form) {
    demo.reports.push(report);
    showReport(report, demo.reports.length - 1);
    form.reset();
    byId("reportFeedback").textContent = "Added to this tab’s moderation queue.";
});

// Remember decisions on received requests and reports, then update the badge.
function countInbox() {
    const pending = byId("inboxRows").querySelectorAll('button[data-result="Accepted"]').length;
    byId("inboxCount").textContent = pending + " new";
}
function showDecision(row, result) {
    if (row.parentElement.id === "inboxRows") {
        row.lastElementChild.textContent = result;
    } else {
        row.cells[3].textContent = result;
        row.lastElementChild.textContent = "Closed";
    }
}
document.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-result]");
    if (!button) return;
    const row = button.closest("tr");
    demo.decisions[row.id] = button.dataset.result;
    showDecision(row, button.dataset.result);
    countInbox();
    saveDemo();
});

// Put saved entries back on the page after a refresh.
if (demo.profile) {
    fillForm("profileForm", demo.profile);
    showProfile(demo.profile);
}
if (demo.availability) {
    fillForm("availabilityForm", demo.availability);
    showAvailability(demo.availability);
}
demo.projects.forEach(showProject);
demo.requests.forEach(showRequest);
demo.messages.forEach(showMessage);
demo.reports.forEach(showReport);
for (const [rowId, result] of Object.entries(demo.decisions)) {
    const row = byId(rowId);
    if (row) showDecision(row, result);
}
countInbox();

byId("creditsButton").addEventListener("click", function () {
    const credits = byId("credits");
    credits.hidden = !credits.hidden;
    this.setAttribute("aria-expanded", String(!credits.hidden));
});

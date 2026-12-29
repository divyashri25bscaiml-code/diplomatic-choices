const scenarios = [
  {
    title: "Border Trade Dispute",
    text: "A neighboring nation has raised tariffs on your agricultural exports. Your advisors are split on how to respond.",
    choices: [
      {
        label: "Negotiate a joint trade summit",
        effects: { trust: 10, economy: 5, security: 0 },
      },
      {
        label: "Impose retaliatory tariffs",
        effects: { trust: -10, economy: -5, security: 10 },
      },
    ],
  },
  {
    title: "Shared River Crisis",
    text: "A drought has lowered the river shared by two allied countries. Both populations need more water.",
    choices: [
      {
        label: "Sign a water-sharing agreement",
        effects: { trust: 15, economy: -5, security: 0 },
      },
      {
        label: "Prioritize domestic reserves first",
        effects: { trust: -15, economy: 10, security: -5 },
      },
    ],
  },
  {
    title: "Defense Pact Offer",
    text: "A regional power invites you to join a mutual defense treaty, which could deter rivals but raise tensions elsewhere.",
    choices: [
      {
        label: "Join the defense pact",
        effects: { trust: -5, economy: 0, security: 20 },
      },
      {
        label: "Remain neutral and focus on diplomacy",
        effects: { trust: 10, economy: 5, security: -10 },
      },
    ],
  },
];

let currentRound = 0;
let stats = { trust: 50, economy: 50, security: 50 };

const statTrustEl = document.getElementById("stat-trust");
const statEconomyEl = document.getElementById("stat-economy");
const statSecurityEl = document.getElementById("stat-security");
const roundIndicatorEl = document.getElementById("round-indicator");
const scenarioTitleEl = document.getElementById("scenario-title");
const scenarioTextEl = document.getElementById("scenario-text");
const choicesContainerEl = document.getElementById("choices-container");
const scenarioCardEl = document.getElementById("scenario-card");
const endCardEl = document.getElementById("end-card");
const endSummaryEl = document.getElementById("end-summary");
const restartBtn = document.getElementById("restart-btn");

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function updateStatsUI() {
  statTrustEl.textContent = stats.trust;
  statEconomyEl.textContent = stats.economy;
  statSecurityEl.textContent = stats.security;
}

function renderScenario() {
  if (currentRound >= scenarios.length) {
    showEndScreen();
    return;
  }

  const scenario = scenarios[currentRound];
  roundIndicatorEl.textContent = `Round ${currentRound + 1} of ${scenarios.length}`;
  scenarioTitleEl.textContent = scenario.title;
  scenarioTextEl.textContent = scenario.text;
  choicesContainerEl.innerHTML = "";

  scenario.choices.forEach((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = choice.label;
    button.addEventListener("click", () => handleChoice(choice.effects));
    choicesContainerEl.appendChild(button);
  });
}

function handleChoice(effects) {
  stats.trust = clamp(stats.trust + effects.trust);
  stats.economy = clamp(stats.economy + effects.economy);
  stats.security = clamp(stats.security + effects.security);
  updateStatsUI();

  currentRound += 1;
  renderScenario();
}

function showEndScreen() {
  scenarioCardEl.classList.add("hidden");
  endCardEl.classList.remove("hidden");

  const avg = Math.round((stats.trust + stats.economy + stats.security) / 3);
  endSummaryEl.textContent = `Your final averages — Trust: ${stats.trust}, Economy: ${stats.economy}, Security: ${stats.security} (Overall: ${avg}/100).`;
}

function restartGame() {
  currentRound = 0;
  stats = { trust: 50, economy: 50, security: 50 };
  updateStatsUI();
  endCardEl.classList.add("hidden");
  scenarioCardEl.classList.remove("hidden");
  renderScenario();
}

restartBtn.addEventListener("click", restartGame);

updateStatsUI();
renderScenario();

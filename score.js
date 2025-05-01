// Global variables
let t1 = 'RCB';
let t2 = 'CSK';
let tossWinner = 'RCB';
let tossDecision = '';
let team1 = '';
let team2 = '';
let innings1BatterStats = {};
let innings1BowlerStats = {};
let noBall = 0; // 0: normal, 1: No ball, 2: Free Hit

let score = 0;
let wickets = 0;
let balls = 0;

let innings = 0; // 0: Before start, 1: Innings 1, 2: Innings 2
let targetScore = 0; // To store the target for the second innings

let batterStats = {}; // using object so keys can be batter names

let scoringButtons = document.querySelectorAll('.button-row button');

let striker = '';
let nonStriker = '';
// Array to store batting details

let bowlerStats = {}; // Object to store bowler stats
let currentBowler = ''; // Current bowler

const overallScoreElement = document.getElementById('overallScore');
const inningsDisplayElement = document.getElementById('inningsDisplay');
const targetDisplayElement = document.getElementById('targetDisplay');
const endMatchSection = document.getElementById('endMatch');

// Function to find the player with the most runs
function getHighestScorer() {
  let highestScorer = '';
  let maxRuns = -1;

  for (const player in batterStats) {
    if (batterStats[player].runs > maxRuns) {
      maxRuns = batterStats[player].runs;
      highestScorer = player;
    }
  }

  for (const player in innings1BatterStats) {
    if (innings1BatterStats[player].runs > maxRuns) {
      maxRuns = innings1BatterStats[player].runs;
      highestScorer = player;
    }
  }

  return { player: highestScorer, runs: maxRuns };
}

// Function to find the most economic bowler (minimum runs per over)
function getMostEconomicBowler() {
  let mostEconomicBowler = '';
  let minEconomy = Infinity;

  for (const bowler in bowlerStats) {
    if (bowlerStats[bowler].balls > 0) {
      const economy =
        bowlerStats[bowler].runs / (bowlerStats[bowler].balls / 6);
      if (economy < minEconomy) {
        minEconomy = economy;
        mostEconomicBowler = bowler;
      }
    }
  }

  for (const bowler in innings1BowlerStats) {
    if (innings1BowlerStats[bowler].balls > 0) {
      const economy =
        innings1BowlerStats[bowler].runs /
        (innings1BowlerStats[bowler].balls / 6);
      if (economy < minEconomy) {
        minEconomy = economy;
        mostEconomicBowler = bowler;
      }
    }
  }

  return { player: mostEconomicBowler, economy: minEconomy.toFixed(2) };
}

// -------------------
// Local Storage
// -------------------

// Save the current match state to localStorage.
function saveMatchState() {
  const state = {
    t1,
    t2,
    tossWinner,
    tossDecision,
    team1,
    team2,
    score,
    wickets,
    balls,
    batterStats,
    bowlerStats,
    striker, // current striker name
    nonStriker, // current non-striker name
    bowlerStats,
    currentBowler,
    innings,
    targetScore,
    oversPerInnings,
    innings1BatterStats,
    innings1BowlerStats,
    noBall,
  };
  localStorage.setItem('matchState', JSON.stringify(state));
}

// Load the match state from localStorage when the page loads.
function loadMatchState() {
  const savedState = localStorage.getItem('matchState');
  const endMatchSection = document.getElementById('endMatch');
  const firstBatterInput = document.getElementById('firstBatterInput');
  const bowlerInput = document.getElementById('bowlerInput');
  const nextInningsButton = document.getElementById('nextInnings');
  const nextBatterInput = document.getElementById('nextBatterInput');

  if (endMatchSection) {
    endMatchSection.style.display = 'none';
  }

  if (savedState) {
    const state = JSON.parse(savedState);

    t1 = state.t1;
    t2 = state.t2;
    tossWinner = state.tossWinner;
    tossDecision = state.tossDecision;
    team1 = state.team1;
    team2 = state.team2;
    oversPerInnings = state.oversPerInnings || 2;
    ballsPerInnings = oversPerInnings * 6;
    score = state.score;
    wickets = state.wickets;
    balls = state.balls;
    batterStats = state.batterStats;
    striker = state.striker;
    nonStriker = state.nonStriker;
    bowlerStats = state.bowlerStats;
    currentBowler = state.currentBowler;
    noBall = state.noBall || 0;
    innings = state.innings || 0;
    targetScore = state.targetScore || 0;

    const savedFirstInnings = localStorage.getItem('firstInningsData');
    if (savedFirstInnings) {
      const firstInnings = JSON.parse(savedFirstInnings);
      innings1BatterStats = firstInnings.batterStats;
      innings1BowlerStats = firstInnings.bowlerStats;
    }

    updateInningsDisplay();
    updateTargetDisplay();

    const oversDisplay = Math.floor(balls / 6) + '.' + (balls % 6);
    if (overallScoreElement) {
      overallScoreElement.textContent = `${team1} ${score}/${wickets} (${oversDisplay}) vs ${team2}`;
    } else {
      console.error('overallScoreElement not found in the DOM.');
    }

    updateStrikerStats();
    updateNonStrikerStats();
    updateBowlerStats(0, false, 0);

    if (nextInningsButton) {
      nextInningsButton.style.display = 'none';
    }
    if (firstBatterInput) {
      firstBatterInput.style.display = 'none';
    }
    if (bowlerInput) {
      bowlerInput.style.display = 'none';
    }
    if (nextBatterInput) {
      nextBatterInput.style.display = 'none';
    }
    if (!currentBowler) {
      bowlerInput.style.display = 'block'; // Show bowler input if no bowler is set
    }
    scoringButtons.forEach((button) => (button.disabled = true));

    if (innings === 1) {
      if (balls === ballsPerInnings || wickets >= 10) {
        if (nextInningsButton) nextInningsButton.style.display = 'block';
      } else if (!striker || !nonStriker) {
        if (firstBatterInput) firstBatterInput.style.display = 'block';
        if (!currentBowler && bowlerInput) bowlerInput.style.display = 'block';
      } else if (
        balls % 6 === 0 &&
        balls > 0 &&
        bowlerInput &&
        bowlerInput.style.display === 'none'
      ) {
        // Extra condition: If it's end of over and bowler input is hidden
        if (bowlerInput) bowlerInput.style.display = 'block';
        scoringButtons.forEach((button) => (button.disabled = true));
      } else if (
        wickets > 0 &&
        batterStats[striker] &&
        batterStats[striker].isOut &&
        !document.getElementById('nextBatterInput').style.display === 'block'
      ) {
        if (nextBatterInput) nextBatterInput.style.display = 'block';
      } else if (striker && nonStriker && currentBowler) {
        scoringButtons.forEach((button) => (button.disabled = false));
      }
    } else if (innings === 2) {
      if (balls === ballsPerInnings || score >= targetScore || wickets >= 10) {
        // Match ended
      } else if (!striker || !nonStriker) {
        if (firstBatterInput) firstBatterInput.style.display = 'block';
        if (!currentBowler && bowlerInput) bowlerInput.style.display = 'block';
      } else if (
        balls % 6 === 0 &&
        balls > 0 &&
        bowlerInput &&
        bowlerInput.style.display === 'none'
      ) {
        // Extra condition: If it's end of over and bowler input is hidden
        if (bowlerInput) bowlerInput.style.display = 'block';
        scoringButtons.forEach((button) => (button.disabled = true));
      } else if (
        wickets > 0 &&
        batterStats[striker] &&
        batterStats[striker].isOut &&
        !document.getElementById('nextBatterInput').style.display === 'block'
      ) {
        if (nextBatterInput) nextBatterInput.style.display = 'block';
      } else if (striker && nonStriker && currentBowler) {
        scoringButtons.forEach((button) => (button.disabled = false));
      }
    } else if (innings === 0) {
      if (firstBatterInput) firstBatterInput.style.display = 'block';
      if (bowlerInput) bowlerInput.style.display = 'block';
    } else if (
      innings === 3 &&
      endMatchSection &&
      localStorage.getItem('matchSummaryData')
    ) {
      let summaryHTML = `<h2>Match Ended</h2>`;
      const summaryDataJSON = localStorage.getItem('matchSummaryData');
      if (summaryDataJSON) {
        const summaryData = JSON.parse(summaryDataJSON);
        summaryHTML += `<p><strong>Result:</strong> ${summaryData.result}</p>`;
        if (summaryData.highestScorer) {
          summaryHTML += `<p><strong>Most Runs:</strong> ${summaryData.highestScorer} (${summaryData.highestScorerRuns} runs)</p>`;
        }
        if (summaryData.mostEconomicBowler) {
          summaryHTML += `<p><strong>Most Economic Bowler:</strong> ${summaryData.mostEconomicBowler} (Economy: ${summaryData.mostEconomicEconomy})</p>`;
        }
      }
      summaryHTML += `<button onclick="window.location.href='summary.html'">View Summary</button>`;
      endMatchSection.innerHTML = summaryHTML;
      endMatchSection.style.display = 'block';
    }
  } else {
    console.warn('No saved match state found.');
    if (firstBatterInput) firstBatterInput.style.display = 'block';
    if (bowlerInput) bowlerInput.style.display = 'block'; // Show bowler input for a new game
    scoringButtons.forEach((button) => (button.disabled = true));
  }
}

// Load the match commentary from localStorage when the page loads.
window.onload = function () {
  loadMatchState();
  loadCommentary();
};

// resetMatch function to clear all match data and localStorage
function resetMatch() {
  // Clear localStorage keys
  localStorage.removeItem('matchState');
  localStorage.removeItem('team1Name');
  localStorage.removeItem('team2Name');
  localStorage.removeItem('tossWinner');
  localStorage.removeItem('tossDecision');
  localStorage.removeItem('targetScore');
  localStorage.removeItem('matchSummary');
  localStorage.removeItem('commentary-log'); // Clear the summary as well
  t1 = '';
  t2 = '';
  tossWinner = '';
  tossDecision = '';
  team1 = '';
  team2 = '';
  score = 0;
  wickets = 0;
  balls = 0;
  innings = 0;
  targetScore = 0;
  batterStats = {};
  striker = '';
  nonStriker = '';
  bowlerStats = {};
  currentBowler = '';
  // Reload the page (or you can redirect to setup page)
  location.reload();
}

// -------------------
// Match setup and batOrder
// -------------------

function startMatch() {
  // Clear previous match state
  resetMatch();

  // Get team names and toss details from input fields
  t1 = document.getElementById('team1').value;
  t2 = document.getElementById('team2').value;
  tossWinner = document.getElementById('tossWinner').value;
  tossDecision = document.getElementById('tossDecision').value;

  localStorage.setItem('team1Name', t1);
  localStorage.setItem('team2Name', t2);
  localStorage.setItem('tossWinner', tossWinner);
  localStorage.setItem('tossDecision', tossDecision);

  oversPerInnings = document.getElementById('overs').value; // Default is 2 overs if not set

  scoringButtons.forEach((button) => {
    button.disabled = true;
  });

  innings = 1; // Start with the first innings
  updateInningsDisplay();

  // Ensure 'nextInnings' button is hidden at the start
  const nextInningsButton = document.getElementById('nextInnings');
  if (nextInningsButton) {
    nextInningsButton.style.display = 'none';
  }

  batOrder();
  saveMatchState();
}

function batOrder() {
  if (tossWinner === 'Team 1' && tossDecision === 'Bat') {
    team1 = t1;
    team2 = t2;
  } else if (tossWinner === 'Team 2' && tossDecision === 'Bowl') {
    team1 = t1;
    team2 = t2;
  } else {
    team1 = t2;
    team2 = t1;
  }
  if (overallScoreElement) {
    overallScoreElement.textContent = `${team1} 0/0 (0.0) vs ${team2}`;
  }

  saveMatchState();
}

// -------------------
// Match Play Functions
// -------------------

// Function to update the innings display
function updateScore(runs, caseType = 0) {
  if (innings > 0 && innings < 3) {
    // Only allow scoring during innings
    if (caseType === 0) {
      //noBall case
      if (noBall === 1) {
        document.getElementById('wicket').disabled = true; //no wicket on no ball

        noBall = 2; //shift to freehit
        score += runs;

        if (batterStats[striker]) {
          batterStats[striker].runs += runs; // Add runs to striker
        }
        updateBowlerStats(runs, false, 0);
        if (overallScoreElement) {
          const overs = Math.floor(balls / 6) + '.' + (balls % 6);
          overallScoreElement.textContent = `${team1} ${score}/${wickets} (${overs}) vs ${team2}`;
          writeCommentary(
            `${overs}`,
            `${currentBowler}`,
            `${striker}`,
            `No Ball: ${runs} runs.`
          );
        }
        document.getElementById('FREEHIT').style.display = 'block';
      } else if (noBall === 2) {
        document.getElementById('wicket').disabled = false;
        // Free Hit case

        noBall = 0;
        score += runs;
        if (batterStats[striker]) {
          batterStats[striker].runs += runs;
        }
        updateBowlerStats(runs, false, 0);
        if (overallScoreElement) {
          const overs = Math.floor(balls / 6) + '.' + (balls % 6);
          overallScoreElement.textContent = `${team1} ${score}/${wickets} (${overs}) vs ${team2}`;
          writeCommentary(
            `${overs}`,
            `${currentBowler}`,
            `${striker}`,
            `Free Hit: ${runs} runs.`
          );
        }
        document.getElementById('FREEHIT').style.display = 'none';
        document.getElementById('noBall').disabled = false;
      } else if (noBall === -1) {
        document.getElementById('wicket').disabled = false;

        score += runs;
        noBall = 0;
        balls++; // Increment balls for the bye
        document.getElementById('FREEHIT').style.display = 'none';
        if (overallScoreElement) {
          const overs = Math.floor(balls / 6) + '.' + (balls % 6);
          overallScoreElement.textContent = `${team1} ${score}/${wickets} (${overs}) vs ${team2}`;
          writeCommentary(
            `${overs}`,
            `${currentBowler}`,
            `${striker}`,
            `Bye: ${runs} runs.`
          );
        }

        updateBowlerStats(runs, false, 1);
        document.getElementById('bye').disabled = false;
      } else {
        document.getElementById('wicket').disabled = false; // Enable wicket button
        score += runs;
        balls++;

        const overs = Math.floor(balls / 6) + '.' + (balls % 6);
        if (overallScoreElement) {
          overallScoreElement.textContent = `${team1} ${score}/${wickets} (${overs}) vs ${team2}`;
        }

        updateBowlerStats(runs);

        if (!batterStats[striker]) {
          batterStats[striker] = {
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            isOut: false,
            innings: innings,
          };
        }
        batterStats[striker].runs += runs;
        batterStats[striker].balls += 1;
        if (runs === 4) batterStats[striker].fours += 1;
        if (runs === 6) batterStats[striker].sixes += 1;

        if (runs % 2 === 1) {
          [striker, nonStriker] = [nonStriker, striker];
        }
        writeCommentary(
          `${overs}`,
          `${currentBowler}`,
          `${striker}`,
          `${runs} runs.`
        );
      }
    } else if (caseType === 1) {
      // Wide ball case
      score += 1; // Add one run to the score
      if (overallScoreElement) {
        const overs = Math.floor(balls / 6) + '.' + (balls % 6);
        overallScoreElement.textContent = `${team1} ${score}/${wickets} (${overs}) vs ${team2}`;
        writeCommentary(`${overs}`, `${currentBowler}`, `${striker}`, `WIDE`);
      }

      updateBowlerStats(1, false, 0); // Add 1 run to bowler stats but do not increment balls
    } else if (caseType === 2) {
      noBall = 1;
      document.getElementById('noBall').disabled = true;
      document.getElementById('wicket').disabled = true; // Disable wicket button on no ball
    } else if (caseType === 3) {
      noBall = -1;
      document.getElementById('bye').disabled = true;
      document.getElementById('wicket').disabled = true; // Disable wicket button on bye
    }
    // End of Innings 1 (after 2 overs = ballsPerInnings balls OR all wickets)
    if (innings === 1 && (balls === ballsPerInnings || wickets >= 10)) {
      scoringButtons.forEach((button) => (button.disabled = true));
      alert('End of Innings 1.');
      document.getElementById('nextInnings').style.display = 'block';
    }
    // End of Innings 2 (after 2 overs = ballsPerInnings balls OR target reached OR all out)
    else if (innings === 2) {
      if (balls === ballsPerInnings || score >= targetScore || wickets >= 10) {
        if (score >= targetScore) {
          alert(`${team1} wins!`);
        } else if (wickets >= 10) {
          alert(`${team2} wins! All wickets down.`);
        } else if (
          balls === ballsPerInnings &&
          score < targetScore &&
          wickets < 10
        ) {
          alert('Innings 2 Over. Match Result:'); // You'll need to determine the winner/tie logic here
        }
        endMatch();
      }
      // Bowler change in Innings 2 (after every over, except potentially the last)
      else if (balls % 6 === 0) {
        [striker, nonStriker] = [nonStriker, striker];
        scoringButtons.forEach((button) => (button.disabled = true));
        alert('End of Over. Please change the bowler.');
        document.getElementById('bowlerInput').style.display = 'block';
      }
    }
    // Bowler change in Innings 1 (after every over, except the 2nd)
    else if (
      innings === 1 &&
      balls % 6 === 0 &&
      balls !== ballsPerInnings &&
      balls > 0 &&
      caseType !== 1 &&
      caseType !== 2 &&
      noBall !== 1 &&
      noBall !== 2 &&
      noBall !== -1
    ) {
      [striker, nonStriker] = [nonStriker, striker];
      scoringButtons.forEach((button) => (button.disabled = true));
      alert('End of Over. Please change the bowler.');
      document.getElementById('bowlerInput').style.display = 'block';
    }

    updateStrikerStats();
    updateNonStrikerStats();
    updateTargetDisplay();
    saveMatchState();
  }
}

// Function to update the striker display
function updateStrikerStats() {
  if (!batterStats[striker]) return;
  const b = batterStats[striker];
  const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(2) : '0.00';

  const strikerStatsElement = document.getElementById('strikerStats');
  if (strikerStatsElement) {
    strikerStatsElement.innerHTML = `
      <td>${striker}</td>
      <td>${b.runs}</td>
      <td>${b.balls}</td>
      <td>${b.fours}</td>
      <td>${b.sixes}</td>
      <td>${sr}</td>
    `;
  }
}

// Function to update the non-striker display
function updateNonStrikerStats() {
  if (!batterStats[nonStriker]) return;
  const b = batterStats[nonStriker];
  const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(2) : '0.00';

  const nonStrikerStatsElement = document.getElementById('nonStrikerStats');
  if (nonStrikerStatsElement) {
    nonStrikerStatsElement.innerHTML = `
      <td>${nonStriker}</td>
      <td>${b.runs}</td>
      <td>${b.balls}</td>
      <td>${b.fours}</td>
      <td>${b.sixes}</td>
      <td>${sr}</td>
    `;
  }
}

// Function for wicket
function showWicketInput() {
  if (innings > 0 && innings < 3) {
    wickets++;
    balls++; // assuming a ball is bowled for the wicket
    const overs = Math.floor(balls / 6) + '.' + (balls % 6);
    if (overallScoreElement) {
      overallScoreElement.textContent = `${team1} ${score}/${wickets} (${overs}) vs ${team2}`;
    }
    let outPlayer = striker;
    let outBowler = currentBowler;

    scoringButtons = document.querySelectorAll('.button-row button');
    scoringButtons.forEach((button) => {
      button.disabled = true;
    });
    updateBowlerStats(0, true);
    if (batterStats[striker]) {
      batterStats[striker].isOut = true;
      batterStats[striker].innings = innings;
    }
    updateStrikerStats();

    if (innings === 1) {
      if (balls === ballsPerInnings || wickets >= 10) {
        alert('End of Innings 1.');
        document.getElementById('nextInnings').style.display = 'block';
        scoringButtons.forEach((button) => (button.disabled = true));
      } else if (balls % 6 === 0) {
        document.getElementById('bowlerInput').style.display = 'block';
        document.getElementById('nextBatterInput').style.display = 'block';
      } else {
        document.getElementById('nextBatterInput').style.display = 'block';
      }
    } else if (innings === 2) {
      if (balls === ballsPerInnings || score >= targetScore || wickets >= 10) {
        if (score >= targetScore) {
          alert(`${team1} wins!`);
        } else if (wickets >= 10) {
          alert(`${team2} wins! All wickets down.`);
        } else if (
          balls === ballsPerInnings &&
          score < targetScore &&
          wickets < 10
        ) {
          alert('Innings 2 Over. Match Result:'); // Determine winner
        }
        endMatch();
      } else if (balls % 6 === 0) {
        document.getElementById('bowlerInput').style.display = 'block';
        document.getElementById('nextBatterInput').style.display = 'block';
      } else {
        document.getElementById('nextBatterInput').style.display = 'block';
      }
    }
    updateTargetDisplay();
    writeCommentary(
      `${overs}`,
      `${outBowler}`,
      `${outPlayer}`,
      `Wicket! ${outPlayer} out.`
    );
    saveMatchState();
  }
}

function addFirstBatters() {
  const name1 = document.getElementById('firstBatterName1').value.trim();
  const name2 = document.getElementById('firstBatterName2').value.trim();

  if (name1 && name2) {
    if (innings === 1) {
      writeCommentary(
        ``,
        `Proceed`,
        `start game`,
        `${team1} won the toss and chose to ${tossDecision}`
      );
    } else if (innings === 2) {
      writeCommentary(``, `Proceed`, `second innings`, ``);
    }
    striker = name1;
    nonStriker = name2;

    // Initialize batter stats for both players
    if (!batterStats[striker]) {
      batterStats[striker] = {
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        innings: innings,
      };
    }
    if (!batterStats[nonStriker]) {
      batterStats[nonStriker] = {
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        innings: innings,
      };
    }

    alert(`Striker: ${striker}, Non-Striker: ${nonStriker} added`);

    scoringButtons.forEach((button) => {
      button.disabled = false;
    });

    // Hide the batter input section
    document.getElementById('firstBatterInput').style.display = 'none';

    // Optionally remove any prompt message
    const prompt = document.getElementById('promptMessage');
    if (prompt) prompt.textContent = '';

    updateStrikerStats();
    updateNonStrikerStats();
  } else {
    alert('Please enter valid names for both batters to start the game.');
  }
  saveMatchState();
}

function addNextBatter() {
  const name = document.getElementById('nextBatterName').value.trim();
  if (name) {
    // If non-striker is empty, shift striker there
    if (!nonStriker && striker) {
      nonStriker = striker;
    }
    // Set new batter as striker
    striker = name;

    // Initialize batter stats if not existing
    if (!batterStats[name]) {
      batterStats[name] = {
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        innings: innings,
      };
    }
    writeCommentary(``, `Batter changed`, `${name}`, ``);

    scoringButtons = document.querySelectorAll('.button-row button');
    scoringButtons.forEach((button) => {
      button.disabled = false;
    });
    document.getElementById('nextBatterInput').style.display = 'none';
    document.getElementById('nextBatterName').value = '';
    ('');

    if (balls % 6 === 0) {
      [striker, nonStriker] = [nonStriker, striker];
      changeBowler();
    }

    updateStrikerStats();
    updateNonStrikerStats();

    alert(`Next batter: ${name} added as striker`);
  }
  saveMatchState();
}

// -------------------
// Bowling  Functions
// -------------------
// Called when changing the bowler.

function changeBowler() {
  scoringButtons.forEach((button) => {
    button.disabled = true;
  });
  document.getElementById('bowlerInput').style.display = 'block';
  const name = document.getElementById('bowlerName').value.trim();
  if (name) {
    currentBowler = name;
    if (!bowlerStats[name]) {
      // Initialize the new bowler’s stats, including ball count and over runs.
      bowlerStats[name] = {
        balls: 0,
        maidens: 0,
        runs: 0,
        wickets: 0,
        currentOverRuns: 0,
        innings: innings,
      };
    } else {
      // Optionally, reset the ball count and current over runs when switching to an existing bowler.
      bowlerStats[name].balls = 0;
      bowlerStats[name].currentOverRuns = 0;
    }

    // Hide the bowler input after selection.
    document.getElementById('bowlerInput').style.display = 'none';
    document.getElementById('bowlerName').value = '';
    writeCommentary(``, `Bowler changed`, `${currentBowler}`, ``);

    // Re-enable scoring buttons (if they were disabled).
    scoringButtons = document.querySelectorAll('.button-row button');
    scoringButtons.forEach((button) => {
      button.disabled = false;
    });

    alert(`Bowler changed to: ${name}`);
    // Display bowler's starting stats (will show "0.0" overs)
    updateBowlerStats();
    saveMatchState();
  } else {
    alert('Please enter next bowler');
  }
}

// This function updates the current bowler's stats per ball,
// accumulates runs scored during the current over, and checks for a maiden.
function updateBowlerStats(runs = 0, isWicket = false, ballsIncrement = 1) {
  if (!currentBowler) return;

  const bowler = bowlerStats[currentBowler];

  // Initialize bowler stats if they don't exist
  if (!bowler) {
    bowlerStats[currentBowler] = {
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      currentOverRuns: 0,
      innings: innings,
    };
  }

  bowlerStats[currentBowler].balls += ballsIncrement;
  bowlerStats[currentBowler].runs += runs;
  bowlerStats[currentBowler].currentOverRuns += runs;
  if (isWicket) bowlerStats[currentBowler].wickets += 1;

  let k = bowlerStats[currentBowler].balls - 1;

  const completedOvers = Math.floor(k / 6);
  const remainingBalls = k % 6;

  let oversDisplay = '';

  if (bowlerStats[currentBowler].balls === 0) {
    oversDisplay = '0.0'; // Start from 0.0
  } else {
    oversDisplay = `${completedOvers}.${remainingBalls}`;
  }

  // Check for maiden
  if (k % 6 === 0 && ballsIncrement === 1 && k > 1) {
    if (bowlerStats[currentBowler].currentOverRuns === 0) {
      bowlerStats[currentBowler].maidens =
        (bowlerStats[currentBowler].maidens || 0) + 1;
    }
    bowlerStats[currentBowler].currentOverRuns = 0; // Reset for the next over
  }

  // Calculate the economy rate.
  const oversBowled = bowlerStats[currentBowler].balls / 6;
  bowlerStats[currentBowler].economy =
    oversBowled > 0
      ? (bowlerStats[currentBowler].runs / oversBowled).toFixed(2)
      : '0.00';

  // Update the bowler stats in the DOM.
  const bowlerStatsElement = document.getElementById('bowlerStats');
  if (bowlerStatsElement) {
    bowlerStatsElement.innerHTML = `
        <td>${currentBowler}</td>
        <td>${oversDisplay}</td>
        <td>${bowlerStats[currentBowler].maidens || 0}</td>
        <td>${bowlerStats[currentBowler].runs}</td>
        <td>${bowlerStats[currentBowler].wickets}</td>
        <td>${bowlerStats[currentBowler].economy}</td>
      `;
  }

  saveMatchState();
}

function nextInnings() {
  targetScore = score + 1;
  updateTargetDisplay();
  localStorage.setItem('targetScore', targetScore);

  innings1BatterStats = JSON.parse(JSON.stringify(batterStats));
  innings1BowlerStats = JSON.parse(JSON.stringify(bowlerStats));

  const innings1Display = document.getElementById('in_1');
  const innings2Display = document.getElementById('in_2');

  if (innings1Display) {
    innings1Display.style.display = 'none';
  }
  if (innings2Display) {
    innings2Display.style.display = 'block';
  }

  // Save first innings data BEFORE resetting variables
  const firstInningsData = {
    score: score,
    wickets: wickets,
    balls: balls,
    batterStats: innings1BatterStats,
    bowlerStats: innings1BowlerStats,
  };
  localStorage.setItem('firstInningsData', JSON.stringify(firstInningsData));

  innings = 2; // Start the second innings
  updateInningsDisplay();

  score = 0;
  wickets = 0;
  balls = 0;
  batterStats = {}; // Clear batter stats for the second innings
  striker = '';
  nonStriker = '';

  bowlerStats = {}; // Clear bowler stats for the second innings
  currentBowler = '';

  // Swap teams for the second innings
  [team1, team2] = [team2, team1];

  const overs = Math.floor(balls / 6) + '.' + (balls % 6);
  if (overallScoreElement) {
    overallScoreElement.textContent = `${team1} 0/0 (${overs}) vs ${team2}`;
  }

  const firstBatterInput = document.getElementById('firstBatterInput');
  const bowlerInput = document.getElementById('bowlerInput');

  if (firstBatterInput) {
    firstBatterInput.style.display = 'block'; // Show batter input for the new innings
    document.getElementById('firstBatterName1').value = '';
    document.getElementById('firstBatterName2').value = '';
  }

  if (bowlerInput) {
    bowlerInput.style.display = 'block'; // Show bowler input for the new innings
    document.getElementById('bowlerName').value = '';
  }

  const strikerStatsElement = document.getElementById('strikerStats');
  if (strikerStatsElement) {
    strikerStatsElement.innerHTML = `<td>Batter</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td>`;
  }

  const nonStrikerStatsElement = document.getElementById('nonStrikerStats');
  if (nonStrikerStatsElement) {
    nonStrikerStatsElement.innerHTML = `<td>Batter</td><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td>`;
  }

  const bowlerStatsElement = document.getElementById('bowlerStats');
  if (bowlerStatsElement) {
    bowlerStatsElement.innerHTML = `<td>Bowler Name</td><td>0.0</td><td>0</td><td>0</td><td>0</td><td>0</td>`;
  }

  document.getElementById('nextInnings').style.display = 'none'; // Hide the button again

  updateScoreboardDisplay();

  saveMatchState();
}

function endMatch() {
  scoringButtons.forEach((button) => (button.disabled = true));
  const nextInningsButton = document.getElementById('nextInnings');
  if (nextInningsButton) {
    nextInningsButton.style.display = 'none';
  }

  const inningsDisplayElement = document.getElementById('inningsDisplay');
  if (inningsDisplayElement) {
    inningsDisplayElement.style.display = 'none';
  }

  let resultMessage = '';
  const highestScorer = getHighestScorer();
  const mostEconomic = getMostEconomicBowler();

  if (score >= targetScore) {
    // Team 2 (chasing) wins
    const wicketsLeft = 10 - wickets;
    const ballsLeft = ballsPerInnings - balls; // Assuming 2 overs per innings
    resultMessage = `${team1} wins by ${wicketsLeft} wickets (${ballsLeft} balls left)!`;
  } else if (score < targetScore - 1) {
    // Team 2 (chasing) loses, Team 1 (batting first) wins
    resultMessage = `${team2} wins by ${targetScore - score} runs!`;
  } else {
    // Match tied or all out
    resultMessage = `Match tied!`;
  }

  // Save match summary data to localStorage
  const summaryData = {
    result: resultMessage,
    highestScorer: highestScorer.player || null,
    highestScorerRuns: highestScorer.runs || null,
    mostEconomicBowler: mostEconomic.player || null,
    mostEconomicEconomy: mostEconomic.economy || null,
  };

  localStorage.setItem('matchSummaryData', JSON.stringify(summaryData));

  if (endMatchSection) {
    let summaryHTML = `<h2>Match Ended</h2><p>${resultMessage}</p>`;
    if (highestScorer.player) {
      summaryHTML += `<p>Most Runs: ${highestScorer.player} (${highestScorer.runs} runs)</p>`;
    }
    if (mostEconomic.player) {
      summaryHTML += `<p>Most Economic Bowler: ${mostEconomic.player} (${mostEconomic.economy} economy)</p>`;
    }
    summaryHTML += `<button onclick="window.location.href='summary.html'">View Summary</button>`;
    endMatchSection.innerHTML = summaryHTML;
    endMatchSection.style.display = 'block';
  } else {
    console.log('Match Result:', resultMessage);
    if (highestScorer.player) {
      console.log(
        'Most Runs:',
        highestScorer.player,
        '(',
        highestScorer.runs,
        'runs)'
      );
    }
    if (mostEconomic.player) {
      console.log(
        'Most Economic Bowler:',
        mostEconomic.player,
        '(',
        mostEconomic.economy,
        'economy)'
      );
    }
  }
  innings = 3; // Mark the match as ended
  writeCommentary(``, `Proceed`, `End`, `End of Match!`);
  saveMatchState();
}

// -------------------
// UI Update Functions
// -------------------

// Function to show the innings number
function updateInningsDisplay() {
  const inningsDisplayElement = document.getElementById('inningsDisplay');
  if (inningsDisplayElement) {
    inningsDisplayElement.textContent = `${innings}`;
  }
}

// Function to update the target score display
function updateTargetDisplay() {
  const targetDisplayElement = document.getElementById('targetDisplay');
  const crrElement = document.getElementById('currentRunRate');
  const rrrElement = document.getElementById('requiredRunRate');

  if (targetDisplayElement) {
    targetDisplayElement.textContent = `${targetScore}`;
  }

  if (innings === 2) {
    // Calculate Current Run Rate (CRR)
    const oversBowled = balls / 6;
    const currentRunRate =
      oversBowled > 0 ? (score / oversBowled).toFixed(2) : '0.00';

    // Calculate Required Run Rate (RRR)
    const remainingBalls = ballsPerInnings - balls;
    const remainingRuns = targetScore - score;
    const requiredRunRate =
      remainingBalls > 0
        ? ((remainingRuns / remainingBalls) * 6).toFixed(2)
        : '0.00';

    if (crrElement) {
      crrElement.textContent = `CRR: ${currentRunRate}`;
    }

    if (rrrElement) {
      rrrElement.textContent = `RRR: ${requiredRunRate}`;
    }
  }
}

// Function to update the scoreboard
function updateScoreboardDisplay(inningsNumber) {
  const innings1ScoreboardElement =
    document.getElementById('innings1Scorecard'); // Corrected ID
  const innings2ScoreboardElement =
    document.getElementById('innings2Scorecard');
  let scoreboardElement;
  let statsToDisplay;

  if (inningsNumber === 1 || innings === 1) {
    scoreboardElement = innings1ScoreboardElement;
    statsToDisplay = innings1BatterStats; // Use the saved stats

    const firstInningsScore = localStorage.getItem('firstInningsData');
    if (firstInningsScore) {
      const data = JSON.parse(firstInningsScore);
      const overs = Math.floor(data.balls / 6) + '.' + (data.balls % 6);
      const teamName =
        (tossWinner === 'Team 1' && tossDecision === 'Bat') ||
        (tossWinner === 'Team 2' && tossDecision === 'Bowl')
          ? t1
          : t2;
      scoreboardElement.innerHTML = `<h3>Innings 1: ${teamName} ${data.score}/${data.wickets} (${overs})</h3>`;
      scoreboardElement.innerHTML += `<table><thead><tr><th>Batter</th><th>Runs</th><th>Balls</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>`;
      for (const batter in data.batterStats) {
        const b = data.batterStats[batter];
        const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(2) : '0.00';
        scoreboardElement.innerHTML += `<tr><td>${batter}${
          b.isOut ? ' (out)' : ''
        }</td><td>${b.runs}</td><td>${b.balls}</td><td>${b.fours}</td><td>${
          b.sixes
        }</td><td>${sr}</td></tr>`;
      }
      scoreboardElement.innerHTML += `</tbody></table>`;
      scoreboardElement.innerHTML += `<h4>Bowling</h4><table><thead><tr><th>Bowler</th><th>Overs</th><th>Mdns</th><th>Runs</th><th>Wkts</th><th>Econ</th></tr></thead><tbody>`;
      for (const bowler in data.bowlerStats) {
        const bo = data.bowlerStats[bowler];
        const oversBowled = Math.floor(bo.balls / 6) + '.' + (bo.balls % 6);
        const economy =
          bo.balls > 0 ? (bo.runs / (bo.balls / 6)).toFixed(2) : '0.00';
        scoreboardElement.innerHTML += `<tr><td>${bowler}</td><td>${oversBowled}</td><td>${
          bo.maidens || 0
        }</td><td>${bo.runs}</td><td>${
          bo.wickets
        }</td><td>${economy}</td></tr>`;
      }
      scoreboardElement.innerHTML += `</tbody></table>`;
      return;
    } else if (scoreboardElement) {
      scoreboardElement.innerHTML = ''; // Clear if no data
    }
  } else if (inningsNumber === 2 || innings === 2) {
    scoreboardElement = innings2ScoreboardElement;
    statsToDisplay = batterStats; // Use current innings stats
    const chasingTeam = team1;
    const overs = Math.floor(balls / 6) + '.' + (balls % 6);
    scoreboardElement.innerHTML = `<h3>Innings 2: ${chasingTeam} ${score}/${wickets} (${overs})</h3>`;
    scoreboardElement.innerHTML += `<table><thead><tr><th>Batter</th><th>Runs</th><th>Balls</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>`;
    for (const batter in statsToDisplay) {
      const b = statsToDisplay[batter];
      const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(2) : '0.00';
      scoreboardElement.innerHTML += `<tr><td>${batter}${
        b.isOut ? ' (out)' : ''
      }</td><td>${b.runs}</td><td>${b.balls}</td><td>${b.fours}</td><td>${
        b.sixes
      }</td><td>${sr}</td></tr>`;
    }
    scoreboardElement.innerHTML += `</tbody></table>`;
    scoreboardElement.innerHTML += `<h4>Bowling</h4><table><thead><tr><th>Bowler</th><th>Overs</th><th>Mdns</th><th>Runs</th><th>Wkts</th><th>Econ</th></tr></thead><tbody>`;
    for (const bowler in bowlerStats) {
      const bo = bowlerStats[bowler];
      const oversBowled = Math.floor(bo.balls / 6) + '.' + (bo.balls % 6);
      const economy =
        bo.balls > 0 ? (bo.runs / (bo.balls / 6)).toFixed(2) : '0.00';
      scoreboardElement.innerHTML += `<tr><td>${bowler}</td><td>${oversBowled}</td><td>${
        bo.maidens || 0
      }</td><td>${bo.runs}</td><td>${bo.wickets}</td><td>${economy}</td></tr>`;
    }
    scoreboardElement.innerHTML += `</tbody></table>`;
    return;
  }

  // Initial display or when innings is 0
  if (scoreboardElement) {
    scoreboardElement.innerHTML = '';
  }
}

// Function to write commentary to the log
function writeCommentary(overDisplay, bowler, batter, runsText) {
  const log = document.getElementById('commentary-log');

  // Create a div with combined ID for filtering
  const entry = document.createElement('div');
  entry.className = 'commentary-entry';
  entry.id = `entry-${bowler}-${batter}`; // e.g. entry-Bumrah-Head

  // Commentary text
  entry.innerHTML = `
    <strong>${overDisplay}</strong> 
    <span class="bowler" onclick="filterBy('bowler', '${bowler}')">${bowler}</span> 
    to 
    <span class="batter" onclick="filterBy('batter', '${batter}')">${batter}</span>, 
    ${runsText} 
  `;

  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;
  commentary = log.innerHTML;
  saveCommentary();
}

function saveCommentary() {
  const log = document.getElementById('commentary-log');
  const commentary = log.innerHTML; // Get the full log's inner HTML
  localStorage.setItem('commentary-log', commentary); // Save it to localStorage
}

function loadCommentary() {
  const savedCommentary = localStorage.getItem('commentary-log');
  if (savedCommentary) {
    const log = document.getElementById('commentary-log');
    log.innerHTML = savedCommentary; // Load saved commentary back into the log
    log.scrollTop = log.scrollHeight; // Ensure the log is scrolled to the bottom
  }
}

// Function to filter commentary by bowler or batter
function filterBy(type, name) {
  const entries = document.getElementsByClassName('commentary-entry');

  for (let entry of entries) {
    const show = entry.id.includes(name);
    entry.style.display = show ? 'block' : 'none';
  }
}

function resetFilter() {
  const entries = document.getElementsByClassName('commentary-entry');
  for (let entry of entries) {
    entry.style.display = 'block';
  }
}

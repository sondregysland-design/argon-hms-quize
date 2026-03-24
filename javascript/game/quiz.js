
// HMS Quiz System for Argon Solutions - Oil & Gas Safety Training Game

var quizActive = false;
var questionsAnswered = [];
var quizCorrectCount = 0;
var quizTotalCount = 0;
var quizQuestions = [];

// Font that supports Norwegian characters (æ, ø, å)
var quizFont = "'Quicksand', sans-serif";
var quizFontBold = "'Quicksand', sans-serif";

// Load quiz questions — uses config.json questions, falls back to quiz-data.json
function loadQuizData() {
    // First try config.json questions
    if (gameConfig && gameConfig.questions && gameConfig.questions.length > 0) {
        quizQuestions = gameConfig.questions;
        console.log('Lastet ' + quizQuestions.length + ' spørsmål fra config.json');
        return;
    }

    // Then try external quiz-data.json
    fetch('./javascript/game/quiz-data.json')
        .then(function(response) {
            if (!response.ok) throw new Error('quiz-data.json not found');
            return response.json();
        })
        .then(function(data) {
            if (Array.isArray(data) && data.length > 0) {
                quizQuestions = data;
                console.log('Lastet ' + quizQuestions.length + ' spørsmål fra quiz-data.json');
            }
        })
        .catch(function(err) {
            console.warn('Ingen spørsmål tilgjengelig: ' + err.message);
        });
}

// Select a question based on context
function selectQuestion(context) {
    var targetDifficulty;
    if (context === 'death') {
        targetDifficulty = Phaser.Math.Between(2, 3);
    } else {
        targetDifficulty = Phaser.Math.Between(1, 2);
    }

    var available = quizQuestions.filter(function(q) {
        return questionsAnswered.indexOf(q.id) === -1 && q.difficulty === targetDifficulty;
    });

    // Fallback: any unused question
    if (available.length === 0) {
        available = quizQuestions.filter(function(q) {
            return questionsAnswered.indexOf(q.id) === -1;
        });
    }

    // Reset if all exhausted
    if (available.length === 0) {
        questionsAnswered = [];
        available = quizQuestions.slice();
    }

    var question = available[Phaser.Math.Between(0, available.length - 1)];
    questionsAnswered.push(question.id);
    return question;
}

// Main entry point — called with context 'death' or 'win'
function showQuiz(context) {
    if (quizActive) return;
    quizActive = true;

    var question = selectQuestion(context);
    drawQuizOverlay.call(this, question, context);
}

// Draw the quiz overlay UI
function drawQuizOverlay(question, context) {
    var scene = this;
    var quizGroup = scene.add.group();
    scene.quizMenuObjects = quizGroup;

    var centerX = screenWidth / 2;

    // Background with gradient-like effect
    var bgColor = gameConfig ? configColor(gameConfig.colors.quizBg) : 0x0a1a3e;
    var bg = scene.add.rectangle(0, screenHeight / 2, worldWidth, screenHeight, bgColor, 0.97).setScrollFactor(0);
    bg.depth = 6;
    quizGroup.add(bg);

    // Decorative top/bottom bars
    var barColor = gameConfig ? configColor(gameConfig.colors.topBar) : 0x3B82F6;
    var topBar = scene.add.rectangle(0, screenHeight * 0.04, worldWidth, screenHeight * 0.005, barColor, 0.8).setScrollFactor(0);
    topBar.depth = 7;
    quizGroup.add(topBar);

    // Category label — from config
    var categoryNames = gameConfig ? gameConfig.categories : {};
    var categoryText = categoryNames[question.category] || "🔧 HMS";

    // Difficulty stars
    var stars = "";
    for (var s = 0; s < 3; s++) {
        stars += s < question.difficulty ? "★" : "☆";
    }

    var accentColor = gameConfig ? gameConfig.colors.accent : '#3B82F6';
    var lightColor = gameConfig ? gameConfig.colors.light : '#60A5FA';

    var headerText = scene.add.text(centerX, screenHeight * 0.06, categoryText, {
        fontFamily: quizFontBold, fontSize: (screenWidth / 40), fontStyle: 'bold',
        align: 'center', fill: accentColor
    }).setOrigin(0.5, 0).setScrollFactor(0);
    headerText.depth = 7;
    quizGroup.add(headerText);

    var diffText = scene.add.text(centerX, screenHeight * 0.12, 'Nivå: ' + stars, {
        fontFamily: quizFont, fontSize: (screenWidth / 55),
        align: 'center', fill: lightColor
    }).setOrigin(0.5, 0).setScrollFactor(0);
    diffText.depth = 7;
    quizGroup.add(diffText);

    // Context indicator — big and clear
    var contextLabel = context === 'death'
        ? "🔴  SVAR RIKTIG FOR Å OVERLEVE!"
        : "🏆  SVAR RIKTIG FOR Å VINNE!";
    var contextColor = context === 'death' ? '#ff6666' : '#66ff66';
    var contextText = scene.add.text(centerX, screenHeight * 0.17, contextLabel, {
        fontFamily: quizFontBold, fontSize: (screenWidth / 45), fontStyle: 'bold',
        align: 'center', fill: contextColor
    }).setOrigin(0.5, 0).setScrollFactor(0);
    contextText.depth = 7;
    quizGroup.add(contextText);

    // Separator line
    var sepLine = scene.add.rectangle(centerX, screenHeight * 0.24, screenWidth * 0.7, 2, 0x444488, 0.6).setScrollFactor(0);
    sepLine.depth = 7;
    quizGroup.add(sepLine);

    // Question text — larger and bolder
    var questionText = scene.add.text(centerX, screenHeight * 0.27, question.question, {
        fontFamily: quizFontBold, fontSize: (screenWidth / 40), fontStyle: 'bold',
        align: 'center', fill: '#ffffff',
        wordWrap: { width: screenWidth * 0.8 }, lineSpacing: 8
    }).setOrigin(0.5, 0).setScrollFactor(0);
    questionText.depth = 7;
    quizGroup.add(questionText);

    // Answer options — bigger, with letter badges
    var labels = ['A', 'B', 'C', 'D'];
    var optionStartY = screenHeight * 0.44;
    var optionSpacing = screenHeight * 0.095;
    var answered = false;
    var optionTexts = [];
    var optionBadges = [];  // circles
    var optionLetters = []; // badge letters
    var questionElements = [headerText, diffText, contextText, sepLine, questionText]; // all elements to hide on answer

    for (var i = 0; i < question.options.length; i++) {
        (function(index) {
            // Letter badge background
            var badgeX = centerX - screenWidth * 0.34;
            var badgeY = optionStartY + (index * optionSpacing) + screenWidth / 100;
            var badgeColor = gameConfig ? configColor(gameConfig.colors.badge) : 0x1E40AF;
            var badge = scene.add.circle(badgeX, badgeY, screenWidth / 70, badgeColor, 0.8).setScrollFactor(0);
            badge.depth = 7;
            quizGroup.add(badge);
            optionBadges.push(badge);

            var badgeLetter = scene.add.text(badgeX, badgeY, labels[index], {
                fontFamily: quizFontBold, fontSize: (screenWidth / 50), fontStyle: 'bold',
                align: 'center', fill: '#ffffff'
            }).setOrigin(0.5).setScrollFactor(0);
            badgeLetter.depth = 7;
            quizGroup.add(badgeLetter);
            optionLetters.push(badgeLetter);

            // Option text
            var optText = scene.add.text(badgeX + screenWidth * 0.04, optionStartY + (index * optionSpacing),
                question.options[index], {
                    fontFamily: quizFont, fontSize: (screenWidth / 50),
                    align: 'left', fill: '#dddddd',
                    wordWrap: { width: screenWidth * 0.6 }, lineSpacing: 4
                }).setOrigin(0, 0).setScrollFactor(0).setInteractive();
            optText.depth = 7;
            quizGroup.add(optText);
            optionTexts.push(optText);

            // Make badge clickable too
            badge.setInteractive();
            badgeLetter.setInteractive();

            // Hover effect
            var hoverOn = function() {
                if (!answered) {
                    optText.setColor('#ffff00');
                    badge.setFillStyle(0xffcc00, 1);
                }
            };
            var hoverOff = function() {
                if (!answered) {
                    optText.setColor('#dddddd');
                    badge.setFillStyle(badgeColor, 0.8);
                }
            };
            optText.on('pointerover', hoverOn);
            optText.on('pointerout', hoverOff);
            badge.on('pointerover', hoverOn);
            badge.on('pointerout', hoverOff);
            badgeLetter.on('pointerover', hoverOn);
            badgeLetter.on('pointerout', hoverOff);

            // Click handler
            var handleClick = function() {
                if (answered) return;
                answered = true;

                var isCorrect = index === question.correctIndex;
                quizTotalCount++;
                if (isCorrect) quizCorrectCount++;

                // Hide ALL question-phase elements for a clean result screen
                var allToHide = questionElements.concat(optionTexts, optionBadges, optionLetters);
                for (var h = 0; h < allToHide.length; h++) {
                    allToHide[h].setVisible(false);
                }

                // --- RESULT SCREEN (clean, no overlap) ---

                // Result icon + text
                var resultMsg, resultIcon;
                if (context === 'death' && isCorrect) {
                    resultIcon = "✅";
                    resultMsg = "RIKTIG!";
                } else if (context === 'death' && !isCorrect) {
                    resultIcon = "❌";
                    resultMsg = "FEIL!";
                } else if (context === 'win' && isCorrect) {
                    resultIcon = "🏆";
                    resultMsg = "RIKTIG!";
                } else {
                    resultIcon = "❌";
                    resultMsg = "FEIL!";
                }
                var resultColor = isCorrect ? '#00ff00' : '#ff4444';

                var iconText = scene.add.text(centerX, screenHeight * 0.12, resultIcon, {
                    fontSize: (screenWidth / 15), align: 'center'
                }).setOrigin(0.5, 0).setScrollFactor(0);
                iconText.depth = 7;
                quizGroup.add(iconText);

                var resultText = scene.add.text(centerX, screenHeight * 0.22, resultMsg, {
                    fontFamily: quizFontBold, fontSize: (screenWidth / 18), fontStyle: 'bold',
                    align: 'center', fill: resultColor
                }).setOrigin(0.5, 0).setScrollFactor(0);
                resultText.depth = 7;
                quizGroup.add(resultText);

                // Sub-message
                var subMsg;
                if (context === 'death' && isCorrect) {
                    subMsg = "Du får leve videre!";
                } else if (context === 'death' && !isCorrect) {
                    subMsg = "Game over...";
                } else if (context === 'win' && isCorrect) {
                    subMsg = "Du vant nivået!";
                } else {
                    subMsg = "Prøv et nytt spørsmål...";
                }
                var subText = scene.add.text(centerX, screenHeight * 0.32, subMsg, {
                    fontFamily: quizFont, fontSize: (screenWidth / 35),
                    align: 'center', fill: '#cccccc'
                }).setOrigin(0.5, 0).setScrollFactor(0);
                subText.depth = 7;
                quizGroup.add(subText);

                // Separator
                var sep2 = scene.add.rectangle(centerX, screenHeight * 0.42, screenWidth * 0.6, 2, 0x444488, 0.6).setScrollFactor(0);
                sep2.depth = 7;
                quizGroup.add(sep2);

                // Correct answer shown
                var correctLabel = scene.add.text(centerX, screenHeight * 0.45, 'Riktig svar:', {
                    fontFamily: quizFont, fontSize: (screenWidth / 55),
                    align: 'center', fill: '#888899'
                }).setOrigin(0.5, 0).setScrollFactor(0);
                correctLabel.depth = 7;
                quizGroup.add(correctLabel);

                var correctAnswerText = scene.add.text(centerX, screenHeight * 0.50,
                    labels[question.correctIndex] + ') ' + question.options[question.correctIndex], {
                    fontFamily: quizFontBold, fontSize: (screenWidth / 40), fontStyle: 'bold',
                    align: 'center', fill: '#00ff00',
                    wordWrap: { width: screenWidth * 0.75 }, lineSpacing: 4
                }).setOrigin(0.5, 0).setScrollFactor(0);
                correctAnswerText.depth = 7;
                quizGroup.add(correctAnswerText);

                // Explanation
                var explanationText = scene.add.text(centerX, screenHeight * 0.59, question.explanation, {
                    fontFamily: quizFont, fontSize: (screenWidth / 50),
                    align: 'center', fill: '#aabbff',
                    wordWrap: { width: screenWidth * 0.75 }, lineSpacing: 6
                }).setOrigin(0.5, 0).setScrollFactor(0);
                explanationText.depth = 7;
                quizGroup.add(explanationText);

                // Score bonus
                if (isCorrect) {
                    var bonus = context === 'death' ? 500 : 1000;
                    addToScore.call(scene, bonus);

                    var bonusText = scene.add.text(centerX, screenHeight * 0.72, '+' + bonus + ' poeng!', {
                        fontFamily: quizFontBold, fontSize: (screenWidth / 35), fontStyle: 'bold',
                        align: 'center', fill: lightColor
                    }).setOrigin(0.5, 0).setScrollFactor(0);
                    bonusText.depth = 7;
                    quizGroup.add(bonusText);
                }

                // Update HMS counter
                updateQuizScore.call(scene);

                // Save stats to localStorage
                localStorage.setItem('quiz-correct', quizCorrectCount);
                localStorage.setItem('quiz-total', quizTotalCount);

                // Continue button
                var btnLabel;
                if (context === 'death' && isCorrect) {
                    btnLabel = '▶  SPILL VIDERE';
                } else if (context === 'win' && !isCorrect) {
                    btnLabel = '▶  NESTE SPØRSMÅL';
                } else if (context === 'death' && !isCorrect) {
                    btnLabel = '▶  FORTSETT';
                } else {
                    btnLabel = '▶  SE RESULTATER';
                }

                var btnColor = (context === 'death' && isCorrect) ? '#00ff00' : '#ffffff';
                var continueBtn = scene.add.text(centerX, screenHeight * 0.82, btnLabel, {
                    fontFamily: quizFontBold, fontSize: (screenWidth / 28), fontStyle: 'bold',
                    align: 'center', fill: btnColor
                }).setOrigin(0.5, 0).setScrollFactor(0).setInteractive();
                continueBtn.depth = 7;
                quizGroup.add(continueBtn);

                // HMS stats at bottom
                var statsText = scene.add.text(centerX, screenHeight * 0.92,
                    'HMS-poeng: ' + quizCorrectCount + '/' + quizTotalCount, {
                    fontFamily: quizFont, fontSize: (screenWidth / 60),
                    align: 'center', fill: '#666688'
                }).setOrigin(0.5, 0).setScrollFactor(0);
                statsText.depth = 7;
                quizGroup.add(statsText);

                continueBtn.on('pointerover', function() { continueBtn.setColor('#ffff00'); });
                continueBtn.on('pointerout', function() { continueBtn.setColor(btnColor); });

                continueBtn.on('pointerdown', function() {
                    onQuizComplete.call(scene, isCorrect, context);
                });
            };

            optText.on('pointerdown', handleClick);
            badge.on('pointerdown', handleClick);
            badgeLetter.on('pointerdown', handleClick);
        })(i);
    }

}

// Clean up quiz overlay elements
function clearQuizOverlay() {
    if (this.quizMenuObjects) {
        var children = this.quizMenuObjects.getChildren().slice();
        for (var i = 0; i < children.length; i++) {
            children[i].destroy();
        }
        this.quizMenuObjects.clear(true, true);
    }
    quizActive = false;
}

// Handle quiz completion
function onQuizComplete(wasCorrect, context) {
    clearQuizOverlay.call(this);

    if (context === 'death') {
        if (wasCorrect) {
            // RESPAWN: correct answer saves the player!
            respawnPlayer.call(this);
        } else {
            // Wrong answer: game over
            gameOverScreen.call(this, timeLeft <= 0);
        }
    } else {
        // Win context
        if (wasCorrect) {
            // Correct answer: you win!
            winScreen.call(this);
        } else {
            // Wrong answer: try another question
            var nextQuestion = selectQuestion(context);
            drawQuizOverlay.call(this, nextQuestion, context);
        }
    }
}

// Respawn player after correct quiz answer on death
function respawnPlayer() {
    var scene = this;

    // Reset game state
    gameOver = false;

    // Find a safe respawn X position (near where player died, but on a platform)
    var respawnX = player.x;
    var respawnY = screenHeight / 2;

    // If player fell off screen, respawn at last safe position or start
    if (player.y > screenHeight - 10) {
        respawnX = Math.max(screenWidth / 3, player.x - screenWidth / 4);
        respawnY = screenHeight / 3;
    }

    // Reset player
    player.body.enable = true;
    player.setPosition(respawnX, respawnY);
    player.setVelocity(0, 0);
    player.setAlpha(1);
    player.depth = 3;
    playerState = 0;
    player.anims.play('idle', true);
    playerBlocked = false;

    // Re-enable goombas
    var goombas = scene.goombasGroup.getChildren();
    for (var i = 0; i < goombas.length; i++) {
        goombas[i].body.enable = true;
        goombas[i].anims.play('goomba-walk', true);
    }

    // Re-enable platforms and blocks
    var platformPieces = scene.platformGroup.getChildren();
    for (var i = 0; i < platformPieces.length; i++) {
        platformPieces[i].body.enable = true;
    }
    var blocks = scene.blocksGroup.getChildren();
    for (var i = 0; i < blocks.length; i++) {
        blocks[i].body.enable = true;
    }
    var misteryBlocks = scene.misteryBlocksGroup.getChildren();
    for (var i = 0; i < misteryBlocks.length; i++) {
        misteryBlocks[i].body.enable = true;
    }
    scene.finalFlagMast.body.enable = true;

    // Resume physics
    scene.physics.resume();

    // Restart music
    scene.gameOverSong.stop();
    if (scene.musicTheme && !scene.musicTheme.isPlaying) {
        scene.musicTheme.play();
    }

    // Restart timer
    if (timeLeft > 0) {
        scene.timeLeftText.stopped = false;
        updateTimer.call(scene);
    }

    // Give invulnerability after respawn
    applyPlayerInvulnerability.call(scene, 3000);
}

// Update the HUD quiz score counter
function updateQuizScore() {
    if (this.quizScoreText) {
        this.quizScoreText.setText('HMS: ' + quizCorrectCount + '/' + quizTotalCount);
    }
}

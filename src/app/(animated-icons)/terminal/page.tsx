"use client"

import { useHoverTimeout } from "@/lib/hooks/use-hover-timeout";
import { useCallback, useEffect, useRef } from "react";
import { AnimationPlaybackControls, easeInOut, easeOut, motion, useReducedMotion } from 'motion/react';
import { useAnimateVariant } from "@/lib/hooks/use-animate-variant";


export default function TerminalAnimation() {
    return (
        <div className="w-full min-h-screen flex justify-center bg-white  items-center text-red-600">
            <TerminalIcon />
        </div>
    )
}


const TerminalIcon = () => {
    const hoverDisabledRef = useRef(false);
    const [scope, animateVariant, animate] = useAnimateVariant();
    const animationControlsRef = useRef<AnimationPlaybackControls[]>([]);
    const clickRunning = useRef(false);
    const isHovered = useRef(false);
    const termRestoreRunning = useRef(false);

    const hoverRunId = useRef(0);

    const shouldReduceMotion = useReducedMotion();
    const idleControlsRef = useRef<AnimationPlaybackControls[]>([]);
    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Idle is repeating keyframe animations (not an async loop), so hover/click can
    // stop it at any point. It starts from a timer so it never cuts off the restore animation.
    const startIdle = useCallback((delay: number) => {
        if (shouldReduceMotion) return;
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
        idleTimerRef.current = setTimeout(() => {
            idleTimerRef.current = null;
            const controls = [
                animateVariant("[data-animate='term-arrow']", termArrowVrnt.idle),
                animateVariant("[data-animate='term-line']", termLineVrnt.idle),
            ];
            idleControlsRef.current = controls.filter((control) => control !== undefined);
        }, delay * 1000);
    }, [animateVariant, shouldReduceMotion]);

    const stopIdle = useCallback(() => {
        if (idleTimerRef.current) {
            clearTimeout(idleTimerRef.current);
            idleTimerRef.current = null;
        }
        if (!idleControlsRef.current.length) return;
        idleControlsRef.current.forEach((control) => control.stop());
        idleControlsRef.current = [];

        // The dash may have been caught mid-tilt (hover replaces this with its own keyframes)
        animateVariant("[data-animate='term-line']", termLineVrnt.rest);
    }, [animateVariant]);

    useEffect(() => {
        startIdle(IDLE_START_DELAY);
        return () => {
            if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
            idleControlsRef.current.forEach((control) => control.stop());
            idleControlsRef.current = [];
        };
    }, [startIdle]);

    const { handleMouseEnter, handleMouseLeave } = useHoverTimeout({
        delay: 100,
        disabledRef: hoverDisabledRef,
        onHoverStart: async () => {
            // console.log("hover call");
            if(clickRunning.current) return;

            stopIdle();
            isHovered.current = true;
            const runId = ++hoverRunId.current;

            const isCancelled = () => runId !== hoverRunId.current || !isHovered.current || clickRunning.current; // hover seq. cancelled

            isHovered.current = true;
            animateVariant("[data-animate='term-line']", termLineVrnt.hover)
            await animateVariant("[data-animate='term-arrow']", termArrowVrnt.hover)

            if (isCancelled()) return;

            // typing state
            await animateVariant("[data-animate='input-bar']", inputBarVrnt.hover)
            if (isCancelled()) return;

            scope.current?.querySelectorAll("[data-animate='typing-dot']").forEach((circle, index: number) => {
                animate(
                    circle,
                    {
                        opacity: 1,
                    },
                    {
                       delay: 0.25*index
                    }
                )
            });
           
        },
        onHoverEnd: async () => {
            // Stop/restore the running animations
            // Only run this when click has not happened - otherwise skip
            isHovered.current = false;
            ++hoverRunId.current; // Invalidate pending hover steps.
            if(clickRunning.current) return;
            console.log("LEAVE")
            scope.current?.querySelectorAll("[data-animate='typing-dot']").forEach((circle, index: number) => {
                animate(
                    circle,
                    {
                        opacity: 0,
                    },
                    {
                       delay: 0.0005*(11-index)
                    }
                )
            });
            animateVariant("[data-animate='input-bar']", inputBarVrnt.initial)

            startIdle(IDLE_REPEAT_DELAY / 2);
            await restoreTermState();

           
        }
    })


    const handleClick = async () => {
        if (clickRunning.current) return;
        /* Click animation in progress */
        // typing-state - reverse
        clickRunning.current = true;
        ++hoverRunId.current;
        stopIdle();
        // Stopping hover animation sequence
        scope.current?.querySelectorAll("[data-animate='typing-dot']").forEach((circle, index: number) => {
            animate(
                circle,
                {
                    opacity: 0,
                },
                {
                   delay: 0.0005*(11-index)
                }
            )
        });
        animateVariant("[data-animate='input-bar']", inputBarVrnt.initial)
        // typing-state - reverse

        let runningAnimations: any  = [];
        scope.current?.querySelectorAll("[data-animate='result-bar']").forEach((circle, index: number) => {
            runningAnimations.push(
                animate(
                    circle,
                    {
                        strokeDashoffset: '0px',
                    },
                    {
                       delay: 0.15*index
                    }
                )
            )
        });
        await Promise.all(runningAnimations);
        console.log("click-bars-done")

        runningAnimations = [];
        await animateVariant("[data-animate='sparkle']", sparkleVrnt.click)
        
        animateVariant("[data-animate='sparkle']", sparkleVrnt.finalSwirl)
        
        //reseting the bars for init state
        scope.current?.querySelectorAll("[data-animate='result-bar']").forEach((circle, index: number) => {
            runningAnimations.push(
                animate(
                    circle,
                    {
                        strokeDashoffset: '53px',
                    },
                    {
                        delay: 0.02*index
                    }
                )
            )
        });
        await Promise.all(runningAnimations);
        animateVariant("[data-animate='sparkle']", sparkleVrnt.initial)

        console.log("CLICK ------ DONE")
        clickRunning.current = false;

        // Restore only if the cursor has already left.
        if (!isHovered.current) {
            startIdle(IDLE_REPEAT_DELAY / 2);
            await restoreTermState();
        }

    }

    const restoreTermState = async () => {
        if (termRestoreRunning.current) return;
      
        termRestoreRunning.current = true;
      
        try {
          await Promise.all([
            animateVariant(
              "[data-animate='term-arrow']",
              termArrowVrnt.restoreInitial
            ),
            animateVariant(
              "[data-animate='term-line']",
              termLineVrnt.restoreInitial
            ),
          ]);
        } finally {
          termRestoreRunning.current = false;
        }
      };
    

    return (
        <svg width="84" height="84" viewBox="0 0 84 84" fill="none" xmlns="http://www.w3.org/2000/svg">
            <motion.g
                ref={scope}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onClick={handleClick}
            >
                <rect width="84" height="84" rx="0" fill="#F3F3F3"/>
                <g>
                    <path data-animate="term-arrow" d="M24.9375 28.875L37.1344 41.0719C37.647 41.5845 37.647 42.4155 37.1344 42.9281L24.9375 55.125" strokeWidth="6.5625" strokeLinecap="round" stroke="#989898"/>
                    <path data-animate="term-line" d="M47.9062 55.125H62.3438" strokeWidth="6.5625" strokeLinecap="round" stroke="#989898"/>
                </g>

                <g data-animate="term-typing">
                    <motion.path data-animate="input-bar" initial={inputBarVrnt.initial} d="M0 55.7812H84" strokeWidth="1.3125" stroke="#989898"/>
                    <motion.path data-animate="input-bar" initial={inputBarVrnt.initial} d="M0 63.6562H84" strokeWidth="1.3125" stroke="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="3.28125" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="11.1562" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="19.0312" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="26.9062" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="34.7812" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="42.6562" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="50.5312" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="58.4062" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="66.2812" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="74.1562" cy="59.7188" r="1.96875" fill="#989898"/>
                    <motion.circle data-animate="typing-dot" initial={typingDotVrnt.initial} cx="82.0312" cy="59.7188" r="1.96875" fill="#989898"/>
                </g>
                <g>
                    <path d="M15.0938 16.4062H38.7188" data-animate="result-bar" strokeDasharray="53px 53px" strokeDashoffset="53px" strokeWidth="3.9375" strokeLinecap="round" stroke="#989898"/>
                    <path d="M15.0938 24.2812H53.1562" data-animate="result-bar" strokeDasharray="53px 53px" strokeDashoffset="53px" strokeWidth="3.9375" strokeLinecap="round" stroke="#989898"/>
                    <path d="M15.0938 32.1562H66.2812" data-animate="result-bar" strokeDasharray="53px 53px" strokeDashoffset="53px" strokeWidth="3.9375" strokeLinecap="round" stroke="#989898"/>
                    <path d="M15.0938 40.0312H62.3438" data-animate="result-bar" strokeDasharray="53px 53px" strokeDashoffset="53px" strokeWidth="3.9375" strokeLinecap="round" stroke="#989898"/>
                    <path d="M15.0938 47.9062H68.9062" data-animate="result-bar" strokeDasharray="53px 55px" strokeDashoffset="53px" strokeWidth="3.9375" strokeLinecap="round" stroke="#989898"/>
                    <motion.path data-animate="sparkle" initial={sparkleVrnt.initial} d="M18.7472 55.0412C19.0702 54.1683 20.3048 54.1683 20.6278 55.0412L21.3 56.8576C21.4015 57.1321 21.6179 57.3485 21.8924 57.45L23.7088 58.1222C24.5817 58.4452 24.5817 59.6798 23.7088 60.0028L21.8924 60.675C21.6179 60.7765 21.4015 60.9929 21.3 61.2674L20.6278 63.0838C20.3048 63.9567 19.0702 63.9567 18.7472 63.0838L18.075 61.2674C17.9735 60.9929 17.7571 60.7765 17.4826 60.675L15.6662 60.0028C14.7933 59.6798 14.7933 58.4452 15.6662 58.1222L17.4826 57.45C17.7571 57.3485 17.9735 57.1321 18.075 56.8576L18.7472 55.0412Z" fill="#989898"/>
                </g>
            </motion.g>
        </svg>
    )
}

// Idle: every few seconds the prompt arrow nudges towards the dash, then the dash winds up and springs back.
// Both parts share one duration + repeatDelay so they stay in sync.
const IDLE_DURATION = 2.4;
const IDLE_START_DELAY = 4;
const IDLE_REPEAT_DELAY = 5;
const idleTransition = {
    duration: IDLE_DURATION,
    repeat: Infinity,
    repeatDelay: IDLE_REPEAT_DELAY,
}

const inputBarVrnt = {
    initial: {
        transform: "translateX(-100%)"
    },
    hover: {
        transform: "translateX(0%)",
        transition: {
            delay: 0.1,
            duration: 0.35,
            ease: easeOut
        }
    },
    click: {

    }
}

const typingDotVrnt = {
    initial: {
        opacity: 0
    }
}
const termLineVrnt = {
    initial: {},
    // A hint of the hover: the same wind-up tilt, but instead of shooting off
    // it darts a few px forward and springs back to rest
    idle: {
        transform: [
            'translateX(0px) translateY(0px) rotate(0deg)',
            'translateX(0px) translateY(0px) rotate(0deg)',
            'translateX(-2px) translateY(0px) rotate(-14deg)',
            'translateX(4px) translateY(0px) rotate(4deg)',
            'translateX(-1px) translateY(0px) rotate(-2deg)',
            'translateX(0.4px) translateY(0px) rotate(0.8deg)',
            'translateX(0px) translateY(0px) rotate(0deg)',
            'translateX(0px) translateY(0px) rotate(0deg)',
        ],
        transition: {
            ...idleTransition,
            times: [0, 0.3, 0.42, 0.49, 0.58, 0.66, 0.73, 1],
            ease: ["linear", easeOut, easeOut, easeInOut, easeInOut, easeOut, "linear"],
        }
    },
    rest: {
        transform: 'translateX(0px) translateY(0px) rotate(0deg)',
        transition: {
            duration: 0.15,
            ease: easeOut,
        }
    },
    hover: {
        transform: [
            'translateX(0px) translateY(0px) rotate(0deg)',
            'translateX(-2px) translateY(0px) rotate(-14deg)',
            'translateX(40px) translateY(0px) rotate(0deg)',
        ],
        transition: {
            duration: 0.5,
            times: [0, 0.6, 1],
            ease: easeOut
        }
    },
    restoreInitial: {
        transform: [
            'translateX(40px) translateY(0px) rotate(0deg)',
            'translateX(2px) translateY(0px) rotate(14deg)',
            'translateX(0px) translateY(0px) rotate(0deg)',
        ],
        transition: {
            delay: 0.24,
            duration: 0.3,
            times: [0, 0.6, 1],
            ease: easeOut
        }
    }
}
const termArrowVrnt = {
    initial: {},
    idle: {
        transform: [
            'translateX(0px) translateY(0px) rotate(0deg)',
            'translateX(2.5px) translateY(0px) rotate(0deg)',
            'translateX(-0.5px) translateY(0px) rotate(0deg)',
            'translateX(0px) translateY(0px) rotate(0deg)',
            'translateX(0px) translateY(0px) rotate(0deg)',
        ],
        transition: {
            ...idleTransition,
            times: [0, 0.1, 0.21, 0.28, 1],
            ease: [easeOut, easeInOut, easeOut, "linear"],
        }
    },
    hover: {
        transform: [
            'translateX(0px) translateY(0px) rotate(0deg)',
            'translateX(-2px) translateY(0px) rotate(-14deg)',
            'translateX(80px) translateY(0px) rotate(0deg)',
        ],
        transition: {
            delay: 0.24,
            duration: 0.5,
            times: [0, 0.6, 1],
            ease: easeOut
        },
    },
    restoreInitial: {
        transform: [
            'translateX(80px) translateY(0px) rotate(0deg)',
            'translateX(2px) translateY(0px) rotate(14deg)',
            'translateX(0px) translateY(0px) rotate(0deg)',
        ],
        transition: {
            // delay: 0.24,
            duration: 0.3,
            times: [0, 0.6, 1],
            ease: easeOut
        },
    }
}

const sparkleVrnt = {
    initial: {
        opacity: 0,
        transform: 'translateX(0px) translateY(0px) rotate(-130deg) scale(1)',
        // rotate: -130,
        filter: 'blur(4px)'
    },
    click: {
        opacity: 1,
        // rotate: 0,
        transform: 'translateX(0px) translateY(0px) rotate(0deg) scale(1)',
        filter: 'blur(0px)',
        transition: {
            // delay: 0.24,
            duration: 0.3,
            ease: easeOut
        }
    },
    finalSwirl: {
        transform: [
            'translateX(0px) translateY(0px) rotate(0deg) scale(1)',
            'translateX(-6px) translateY(20px) rotate(40deg) scale(23)',
            'translateX(-6px) translateY(20px) rotate(80deg) scale(23)',
        ],
        opacity: [1, 1, 0],
        filter: ['blur(0px)', 'blur(0px)', 'blur(4px)'],
        transition: {
            duration: 0.6,
            // times: [0, 0.2, 0.6, 1],
            ease: easeOut
        }
    }
}
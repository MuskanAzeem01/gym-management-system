
"use client";

import "./homepage.css";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import NextImage from "next/image";
import api from "@/lib/api";

import {
  FiArrowRight,
  FiArrowUpRight,
  FiCheckCircle,
  FiClock,
  FiUsers,
  FiActivity,
  FiCalendar,
  FiMenu,
  FiX,
  FiZap,
  FiTarget,
  FiAward,
  FiPlay,
  FiLogOut,
  FiUser,
  FiChevronDown,
} from "react-icons/fi";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface Trainer {
  _id: string;
  fullName: string;
  specialization: string;
  experience: number;
}

interface Plan {
  _id: string;
  name: string;
  description: string;
  durationDays: number;
  price: number;
  features: string[];
}

interface GymClass {
  _id: string;
  name: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  duration: number;
  capacity: number;
  bookedCount: number;
  trainer?: {
    fullName: string;
    specialization: string;
  };
}

interface HomeData {
  trainers: Trainer[];
  plans: Plan[];
  classes: GymClass[];
  stats: {
    totalMembers: number;
    activeMemberships: number;
    totalTrainers: number;
    upcomingClasses: number;
  };
}

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "trainer" | "member" | string;
}

interface MemberMembership {
  _id: string;
  status: "Active" | "Expired" | "Cancelled";
  endDate: string;
}

const emptyData: HomeData = {
  trainers: [],
  plans: [],
  classes: [],
  stats: {
    totalMembers: 0,
    activeMemberships: 0,
    totalTrainers: 0,
    upcomingClasses: 0,
  },
};

export default function HomePage() {
  const router = useRouter();

  const [data, setData] = useState<HomeData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  // Authentication and profile state
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [authError, setAuthError] = useState("");
  const [hasActiveMembership, setHasActiveMembership] = useState(false);

  // Contact form state
  const [contactLoading, setContactLoading] = useState(false);

  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "",
  });

  const [contactNotice, setContactNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Load homepage data
  useEffect(() => {
    let active = true;

    const loadHomepage = async () => {
      try {
        const response = await fetch(`${API_URL}/public/home`, {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load homepage data.");
        }

        const result = await response.json();

        if (!result.success || !result.data) {
          throw new Error("Homepage data is unavailable.");
        }

        if (active) {
          setData({
            trainers: Array.isArray(result.data.trainers)
              ? result.data.trainers
              : [],
            plans: Array.isArray(result.data.plans)
              ? result.data.plans
              : [],
            classes: Array.isArray(result.data.classes)
              ? result.data.classes
              : [],
            stats: {
              ...emptyData.stats,
              ...(result.data.stats || {}),
            },
          });

          setError("");
        }
      } catch {
        if (active) {
          setError("Live gym data is temporarily unavailable.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadHomepage();

    return () => {
      active = false;
    };
  }, []);

  // Verify logged-in user and membership from backend
  useEffect(() => {
    let active = true;

    const loadUserProfile = async () => {
      try {
        setProfileLoading(true);
        setAuthError("");

        const response = await api.get("/auth/me");

        const authenticatedUser: AuthUser | undefined =
          response.data?.user;

        if (!authenticatedUser?.id || !authenticatedUser?.role) {
          throw new Error("Invalid authentication response.");
        }

        if (!active) return;

        setUser(authenticatedUser);

        if (authenticatedUser.role !== "member") {
          setHasActiveMembership(false);
          return;
        }

        try {
          const membershipResponse = await api.get(
            `/memberships/member/${authenticatedUser.id}`
          );

          const memberships: MemberMembership[] =
            membershipResponse.data?.memberships || [];

          const currentDate = new Date();

          const activeMembership = memberships.some((membership) => {
            if (membership.status !== "Active" || !membership.endDate) {
              return false;
            }

            const endDate = new Date(membership.endDate);

            return (
              !Number.isNaN(endDate.getTime()) &&
              endDate > currentDate
            );
          });

          if (active) {
            setHasActiveMembership(activeMembership);
          }
        } catch {
          if (active) {
            setHasActiveMembership(false);
          }
        }
      } catch {
        if (active) {
          setUser(null);
          setHasActiveMembership(false);
        }
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    };

    loadUserProfile();

    return () => {
      active = false;
    };
  }, []);

  // Reveal sections smoothly as the visitor scrolls.
  useEffect(() => {
    const elements = document.querySelectorAll(".reveal");

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => {
        element.classList.add("is-visible");
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [loading, data.trainers, data.plans, data.classes]);

  // Close mobile navigation
  const closeMenu = () => {
    setMenuOpen(false);
  };

  // Membership navigation
  const handleMembershipNavigation = () => {
    closeMenu();
    setProfileMenuOpen(false);

    if (!user) {
      router.push("/login?redirect=plans");
      return;
    }

    document.getElementById("plans")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  // Role-based profile destination
  const getProfileLink = () => {
    if (!user) return "/login";

    switch (user.role) {
      case "admin":
        return "/admin/dashboard";

      case "trainer":
        return "/trainer";

      case "member":
        return "/account";

      default:
        return "/";
    }
  };

  // Secure backend logout
    // Secure backend logout
  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setAuthError("");

    try {
      // Step 1: Generate and receive a fresh CSRF token
      const csrfResponse = await api.get("/auth/csrf-token");

      const csrfToken = csrfResponse.data?.csrfToken;

      if (typeof csrfToken !== "string" || !csrfToken) {
        throw new Error("Unable to initialize request security.");
      }

      // Step 2: Send CSRF token with logout request
      await api.post(
        "/auth/logout",
        {},
        {
          headers: {
            "X-CSRF-Token": csrfToken,
          },
        }
      );

      // Step 3: Clear frontend authentication state
      setUser(null);
      setHasActiveMembership(false);
      setProfileMenuOpen(false);
      setMenuOpen(false);

      // Step 4: Return to homepage
      router.replace("/");
      router.refresh();

    } catch (error: unknown) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : error instanceof Error
          ? error.message
          : undefined;

      setAuthError(message || "Logout failed. Please try again.");

    } finally {
      setLoggingOut(false);
    }
  };

  // Contact form submission
  const handleContactSubmit = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setContactLoading(true);
      setContactNotice(null);

      const csrfResponse = await api.get("/auth/csrf-token");
      const csrfToken = csrfResponse.data.csrfToken;

      if (!csrfToken) {
        throw new Error("Unable to initialize request security.");
      }

      const response = await api.post(
        "/public/contact",
        contactForm,
        {
          headers: {
            "X-CSRF-Token": csrfToken,
          },
        }
      );

      setContactNotice({
        type: "success",
        message:
          response.data.message ||
          "Your message has been sent successfully!",
      });

      setContactForm({
        name: "",
        email: "",
        subject: "",
        message: "",
        website: "",
      });
    } catch (error: unknown) {
      const errorMessage = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : error instanceof Error
          ? error.message
          : undefined;

      setContactNotice({
        type: "error",
        message:
          errorMessage ||
          "Unable to send your message. Please try again.",
      });
    } finally {
      setContactLoading(false);
    }
  };

  return (
    <main className="gym-home">
      {/* BACKGROUND ATMOSPHERE */}
      <div className="site-noise" aria-hidden="true" />
      <div className="ambient-light ambient-orange" aria-hidden="true" />
      <div className="ambient-light ambient-purple" aria-hidden="true" />

      {/* NAVBAR */}
      <header className="home-navbar">
        <div className="navbar-inner">
          <Link href="/" className="home-logo" onClick={closeMenu}>
            <NextImage
              src="/gymlogo.png"
              alt="GymFlow Logo"
              width={190}
              height={64}
              priority
              className="gymflow-brand-logo"
            />
          </Link>

          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
          >
            {menuOpen ? <FiX /> : <FiMenu />}
          </button>

          <nav
            id="main-navigation"
            className={`home-nav-links ${menuOpen ? "nav-open" : ""}`}
          >
            <a href="#home" onClick={closeMenu}>Home</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <a href="#trainers" onClick={closeMenu}>Trainers</a>

            <a
              href={user ? "#plans" : "/login?redirect=plans"}
              onClick={(e) => {
                e.preventDefault();
                handleMembershipNavigation();
              }}
            >
              Membership
            </a>

            <a href="#classes" onClick={closeMenu}>Classes</a>
            <a href="#contact" onClick={closeMenu}>Contact</a>

            {/* MOBILE NAV ACTIONS */}
            <div className="mobile-nav-actions">
              {profileLoading ? (
                <span className="nav-login">Loading...</span>
              ) : user ? (
                <>
                  <Link
                    href={getProfileLink()}
                    onClick={closeMenu}
                    className="flex items-center gap-3"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary font-bold text-white">
                      {user.name?.trim().charAt(0).toUpperCase() || "U"}
                    </span>

                    <span className="max-w-45 truncate text-sm font-semibold">
                      {user.name}
                    </span>
                  </Link>

                  {user.role === "member" && (
                    <>
                      <Link
                        href="/account"
                        onClick={closeMenu}
                        className="nav-login"
                      >
                        <FiUser /> My Profile
                      </Link>

                      <a
                        href="#plans"
                        onClick={(e) => {
                          e.preventDefault();
                          handleMembershipNavigation();
                        }}
                        className="nav-login"
                      >
                        <FiAward />
                        {hasActiveMembership
                          ? "Renew Membership"
                          : "Choose Membership"}
                      </a>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="nav-login"
                  >
                    <FiLogOut />
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>

                  {authError && (
                    <p className="text-xs text-red-400">{authError}</p>
                  )}
                </>
              ) : (
                <>
                  <Link href="/login" onClick={closeMenu}>
                    Login
                  </Link>

                  <Link
                    href="/signup"
                    className="nav-join"
                    onClick={closeMenu}
                  >
                    Join Now <FiArrowUpRight />
                  </Link>
                </>
              )}
            </div>
          </nav>

          {/* DESKTOP PROFILE ACTIONS */}
          <div className="desktop-nav-actions">
            {profileLoading ? (
              <span className="nav-login">Loading...</span>
            ) : user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setProfileMenuOpen((previous) => !previous)
                  }
                  className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-2 text-foreground transition hover:border-primary"
                  aria-expanded={profileMenuOpen}
                  aria-label="Open profile menu"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                    {user.name?.trim().charAt(0).toUpperCase() || "U"}
                  </span>

                  <span className="max-w-32.5 truncate text-sm font-semibold">
                    {user.name}
                  </span>

                  <FiChevronDown />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
                    <div className="border-b border-border px-4 py-4">
                      <p className="font-semibold text-foreground">
                        {user.name}
                      </p>

                      <p className="mt-1 break-all text-xs text-muted">
                        {user.email}
                      </p>

                      <p className="mt-2 text-xs capitalize text-muted">
                        {user.role}
                      </p>
                    </div>

                    <Link
                      href={getProfileLink()}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-sm text-foreground transition hover:bg-background"
                    >
                      <FiUser />
                      {user.role === "member"
                        ? "My Profile"
                        : "My Dashboard"}
                    </Link>

                    {user.role === "member" && (
                      <a
                        href="#plans"
                        onClick={(e) => {
                          e.preventDefault();
                          handleMembershipNavigation();
                        }}
                        className="flex items-center gap-3 px-4 py-3 text-sm text-foreground transition hover:bg-background"
                      >
                        <FiAward />
                        {hasActiveMembership
                          ? "Renew Membership"
                          : "Choose Membership"}
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="flex w-full items-center gap-3 border-t border-border px-4 py-3 text-left text-sm text-red-400 transition hover:bg-background disabled:opacity-50"
                    >
                      <FiLogOut />
                      {loggingOut ? "Logging out..." : "Logout"}
                    </button>

                    {authError && (
                      <p className="border-t border-border px-4 py-3 text-xs text-red-400">
                        {authError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="nav-login">
                  Login
                </Link>

                <Link href="/signup" className="nav-join">
                  Join Now <FiArrowUpRight />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* CINEMATIC HERO */}
      <section className="hero-section" id="home">
        <div className="hero-image" aria-hidden="true" />
        <div className="hero-image-overlay" aria-hidden="true" />
        <div className="hero-grid-lines" aria-hidden="true" />

        <div className="hero-inner">
          <div className="hero-content">
            <div className="hero-eyebrow">
              <span className="eyebrow-pulse" />
              <FiZap />
              <span>YOUR FITNESS. YOUR NEXT LEVEL.</span>
            </div>

            <h1 className="animated-hero-title">
              <span className="typing-line typing-first">PUSH YOUR</span>
              <span className="typing-line typing-second">LIMITS.</span>
              <span className="gradient-text typing-third">
                OWN YOUR POWER.
              </span>
            </h1>

            <p className="hero-description">
              Great things happen when you show up. Train with purpose,
              discover your potential and make every workout count.
            </p>

            <div className="hero-actions">
              <Link href="/signup" className="primary-button">
                Start Your Journey <FiArrowUpRight />
              </Link>

              <a href="#about" className="hero-explore">
                <span className="play-icon"><FiPlay /></span>
                <span>Explore GymFlow</span>
              </a>
            </div>

            <div className="hero-proof">
              <FiCheckCircle />
              <span>Real trainers. Real plans. Real progress.</span>
            </div>
          </div>

          <div className="hero-side-message">
            <span>NO EXCUSES</span>
            <strong>JUST<br />RESULTS.</strong>
            <i />
          </div>

          <div className="hero-bottom-label">
            <span>01</span>
            <span className="hero-bottom-line" />
            <span>MAKE YOUR MOVE</span>
          </div>
        </div>

        <div className="hero-image-caption">
          <span>GYMFLOW / PERFORMANCE / PROGRESS</span>
          <span>EST. FOR YOUR NEXT LEVEL</span>
        </div>
      </section>

      {/* LIVE DATABASE STATS */}
      <section className="stats-section">
        <div className="section-container stats-grid">
          <Stat
            icon={<FiUsers />}
            value={data.stats.totalMembers}
            label="Total Members"
            loading={loading}
            color="orange"
          />

          <Stat
            icon={<FiCheckCircle />}
            value={data.stats.activeMemberships}
            label="Active Memberships"
            loading={loading}
            color="green"
          />

          <Stat
            icon={<FiAward />}
            value={data.stats.totalTrainers}
            label="Expert Trainers"
            loading={loading}
            color="purple"
          />

          <Stat
            icon={<FiCalendar />}
            value={data.stats.upcomingClasses}
            label="Upcoming Classes"
            loading={loading}
            color="cyan"
          />
        </div>
      </section>

      {/* ABOUT */}
      <section className="about-section section-container" id="about">
        <div className="about-visual reveal">
          <div className="about-photo" />
          <div className="about-photo-shade" />

          <div className="about-photo-label">
            <span>YOUR JOURNEY</span>
            <strong>STARTS HERE.</strong>
          </div>

          <div className="about-photo-mark"><FiTarget /></div>
          <div className="about-photo-index">GYMFLOW / 001</div>
        </div>

        <div className="about-copy reveal">
          <SectionEyebrow>ABOUT GYMFLOW</SectionEyebrow>

          <h2>
            MORE THAN
            <br />
            A GYM<span>.</span>
            <br />
            <em>A BETTER YOU.</em>
          </h2>

          <p>
            Your fitness journey deserves more than a place to work out.
            GymFlow brings professional trainers, membership plans and
            scheduled sessions together, so you can focus on your goals.
          </p>

          <Link href="/signup" className="text-link">
            Discover your potential <FiArrowRight />
          </Link>

          <div className="about-mini-points">
            <div><FiCheckCircle /> Structured sessions</div>
            <div><FiCheckCircle /> Professional guidance</div>
            <div><FiCheckCircle /> A community that moves</div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section">
        <div className="section-container">
          <div className="features-heading reveal">
            <SectionEyebrow>THE GYMFLOW EXPERIENCE</SectionEyebrow>
            <h2>YOUR GOALS. <span>OUR FLOW.</span></h2>
          </div>

          <div className="features-grid">
            <Feature
              icon={<FiActivity />}
              number="01"
              title="Train With Purpose"
              text="Bring structure and consistency to your fitness routine."
              accent="orange"
            />

            <Feature
              icon={<FiUsers />}
              number="02"
              title="Expert Guidance"
              text="Explore trainers and discover their specializations."
              accent="purple"
            />

            <Feature
              icon={<FiZap />}
              number="03"
              title="Keep Moving"
              text="Find classes and membership options that fit your goals."
              accent="cyan"
            />
          </div>
        </div>
      </section>

      {/* TRAINERS */}
      <section className="content-section trainers-section" id="trainers">
        <div className="section-container">
          <SectionHeading
            eyebrow="MEET THE TEAM"
            title="TRAIN WITH"
            highlight="EXPERTS."
            description="Meet our active trainers and explore their expertise."
          />

          {error && <p className="data-message error-message">{error}</p>}

          {loading ? (
            <p className="data-message">Loading trainers...</p>
          ) : data.trainers.length === 0 ? (
            <EmptyState message="No trainers available right now." />
          ) : (
            <div className="trainers-grid">
              {data.trainers.map((trainer, index) => (
                <article className="trainer-card reveal" key={trainer._id}>
                  <div className="trainer-card-top">
                    <span>GYMFLOW TRAINER</span>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </div>

                  <div className="trainer-avatar">
                    <span>
                      {trainer.fullName.charAt(0).toUpperCase()}
                    </span>
                    <div className="trainer-avatar-ring" />
                  </div>

                  <div className="trainer-info">
                    <h3>{trainer.fullName}</h3>
                    <p>{trainer.specialization}</p>
                  </div>

                  <div className="trainer-card-bottom">
                    <span>
                      <FiClock /> {trainer.experience}{" "}
                      {trainer.experience === 1 ? "Year" : "Years"} Experience
                    </span>
                    <FiArrowUpRight />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* MEMBERSHIP PLANS */}
      <section className="content-section plans-section" id="plans">
        <div className="section-container">
          <SectionHeading
            eyebrow="MEMBERSHIP OPTIONS"
            title="FIND YOUR"
            highlight="FIT."
            description="Explore our currently active membership plans."
          />

          {loading ? (
            <p className="data-message">Loading membership plans...</p>
          ) : data.plans.length === 0 ? (
            <EmptyState message="No active membership plans available." />
          ) : (
            <div className="plans-grid">
              {data.plans.map((plan, index) => (
                <article
                  className={`plan-card reveal ${
                    index === 1 ? "plan-featured" : ""
                  }`}
                  key={plan._id}
                >
                  {index === 1 && (
                    <div className="plan-popular">
                      <FiZap /> POPULAR
                    </div>
                  )}

                  <div className="plan-card-top">
                    <span>GYMFLOW MEMBERSHIP</span>
                    <FiAward />
                  </div>

                  <h3>{plan.name}</h3>
                  <p className="plan-description">{plan.description}</p>

                  <div className="plan-price">
                    <span>Rs.</span>
                    {plan.price.toLocaleString("en-PK")}
                  </div>

                  <div className="plan-duration">
                    <FiClock /> {plan.durationDays} Days Membership
                  </div>

                  <div className="plan-divider" />

                  <ul>
                    {plan.features.map((feature, featureIndex) => (
                      <li key={`${plan._id}-${featureIndex}`}>
                        <FiCheckCircle /> {feature}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={
                      user
                        ? `/membership/purchase/${plan._id}`
                        : `/login?redirect=${encodeURIComponent(
                            `/membership/purchase/${plan._id}`
                          )}`
                    }
                    className="plan-button"
                  >
                    Choose This Plan <FiArrowUpRight />
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CLASSES */}
      <section className="content-section classes-section" id="classes">
        <div className="section-container">
          <SectionHeading
            eyebrow="UPCOMING SESSIONS"
            title="FIND YOUR"
            highlight="RHYTHM."
            description="Explore scheduled gym classes."
          />

          {loading ? (
            <p className="data-message">Loading classes...</p>
          ) : data.classes.length === 0 ? (
            <EmptyState message="No upcoming classes scheduled." />
          ) : (
            <div className="classes-grid">
              {data.classes.map((gymClass, index) => (
                <article className="class-card reveal" key={gymClass._id}>
                  <div className={`class-visual class-visual-${index % 3}`}>
                    <span>{gymClass.category}</span>
                    <strong>{String(index + 1).padStart(2, "0")}</strong>
                    <FiActivity />
                  </div>

                  <div className="class-card-content">
                    <h3>{gymClass.name}</h3>
                    <p>{gymClass.description}</p>

                    <div className="class-details">
                      <div>
                        <FiCalendar />{" "}
                        {new Date(gymClass.date).toLocaleDateString()}
                      </div>

                      <div>
                        <FiClock /> {gymClass.startTime} · {gymClass.duration} min
                      </div>

                      <div>
                        <FiUsers /> {gymClass.bookedCount}/{gymClass.capacity} Booked
                      </div>
                    </div>

                    {gymClass.trainer && (
                      <div className="class-trainer">
                        <span className="class-trainer-icon">
                          <FiActivity />
                        </span>

                        <span>
                          <small>SESSION TRAINER</small>
                          {gymClass.trainer.fullName}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section className="contact-section" id="contact">
        <div className="section-container contact-container">
          <div className="contact-info reveal">
            <SectionEyebrow>GET IN TOUCH</SectionEyebrow>

            <h2>
              LET&apos;S START
              <br />
              <span>YOUR JOURNEY.</span>
            </h2>

            <p>
              Have questions about membership, training or GymFlow?
              Send us a message. Our team will get back to you.
            </p>

            <div className="contact-detail">
              <FiActivity />
              <span>
                <strong>GYMFLOW</strong>
                <small>YOUR FITNESS. YOUR NEXT LEVEL.</small>
              </span>
            </div>

            <div className="contact-detail">
              <FiClock />
              <span>
                <strong>We&apos;re here to help</strong>
                <small>Send us your questions anytime.</small>
              </span>
            </div>
          </div>

          <form
            className="contact-form reveal"
            onSubmit={handleContactSubmit}
          >
            <div className="contact-form-heading">
              <span>CONTACT FORM</span>
              <h3>Send us a message<span>.</span></h3>
            </div>

            <div className="contact-input-row">
              <input
                type="text"
                placeholder="Your Name"
                value={contactForm.name}
                maxLength={80}
                autoComplete="name"
                onChange={(e) =>
                  setContactForm({
                    ...contactForm,
                    name: e.target.value,
                  })
                }
                required
              />

              <input
                type="email"
                placeholder="Your Email"
                value={contactForm.email}
                maxLength={254}
                autoComplete="email"
                onChange={(e) =>
                  setContactForm({
                    ...contactForm,
                    email: e.target.value,
                  })
                }
                required
              />
            </div>

            <input
              type="text"
              placeholder="Subject"
              value={contactForm.subject}
              maxLength={120}
              onChange={(e) =>
                setContactForm({
                  ...contactForm,
                  subject: e.target.value,
                })
              }
              required
            />

            <textarea
              placeholder="Write your message..."
              value={contactForm.message}
              maxLength={3000}
              rows={6}
              onChange={(e) =>
                setContactForm({
                  ...contactForm,
                  message: e.target.value,
                })
              }
              required
            />

            {/* Honeypot field */}
            <div className="contact-honeypot" aria-hidden="true">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={contactForm.website}
                onChange={(e) =>
                  setContactForm({
                    ...contactForm,
                    website: e.target.value,
                  })
                }
              />
            </div>

            <button
              type="submit"
              className="contact-submit"
              disabled={contactLoading}
            >
              {contactLoading ? "SENDING..." : "SEND MESSAGE"}
              <FiArrowUpRight />
            </button>

            <p className="contact-form-note">
              Your message will be sent securely to the GymFlow team.
            </p>
          </form>
        </div>

        {/* SUCCESS / ERROR POPUP */}
        {contactNotice && (
          <div className="contact-popup-backdrop">
            <div
              className={`contact-popup ${contactNotice.type}`}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="contact-popup-title"
            >
              <button
                type="button"
                className="contact-popup-close"
                onClick={() => setContactNotice(null)}
                aria-label="Close notification"
              >
                <FiX />
              </button>

              {contactNotice.type === "success" ? (
                <FiCheckCircle className="popup-icon" />
              ) : (
                <FiX className="popup-icon" />
              )}

              <h3 id="contact-popup-title">
                {contactNotice.type === "success"
                  ? "Message Sent!"
                  : "Submission Failed"}
              </h3>

              <p>{contactNotice.message}</p>

              <button
                type="button"
                className="popup-ok-button"
                onClick={() => setContactNotice(null)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </section>

      {/* MOTIVATIONAL CTA */}
      <section className="cta-section section-container">
        <div className="cta-photo" />
        <div className="cta-overlay" />

        <div className="cta-content reveal">
          <SectionEyebrow>YOUR NEXT CHAPTER STARTS NOW</SectionEyebrow>

          <h2>
            READY TO
            <br />
            <span>LEVEL UP?</span>
          </h2>

          <p>
            Take the first step. Find your plan, meet your trainers
            and make GymFlow part of your journey.
          </p>

          <Link href="/signup" className="primary-button">
            Join GymFlow <FiArrowUpRight />
          </Link>
        </div>

        <div className="cta-side-text">SHOW UP. MOVE FORWARD.</div>
      </section>

      {/* FOOTER */}
      <footer className="home-footer">
        <div className="section-container">
          <div className="footer-main">
            <div className="footer-brand">
              <Link href="/" className="home-logo">
                <NextImage
                  src="/gymlogo.png"
                  alt="GymFlow Logo"
                  width={190}
                  height={64}
                  className="gymflow-brand-logo"
                />
              </Link>

              <p>Build strength. Build consistency. Build your future.</p>
            </div>

            <div className="footer-links">
              <Link href="/login">Login</Link>
              <Link href="/signup">Sign Up</Link>
              <a href="#about">About</a>
              <a href="#trainers">Trainers</a>
              <a href="#classes">Classes</a>
              <a href="#contact">Contact Us</a>
              <a href="#home">Back to top ↑</a>
            </div>
          </div>

          <div className="footer-bottom">
            <small>© 2026 GymFlow. All rights reserved.</small>
            <span>BUILT FOR YOUR NEXT LEVEL <FiZap /></span>
          </div>
        </div>
      </footer>
    </main>
  );
}

function Stat({
  icon,
  value,
  label,
  loading,
  color,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  loading: boolean;
  color: string;
}) {
  return (
    <div className={`stat-item stat-${color}`}>
      <div className="stat-icon">{icon}</div>

      <div className="stat-copy">
        <strong>
          {loading ? "—" : value.toLocaleString("en-PK")}
        </strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

function Feature({
  icon,
  number,
  title,
  text,
  accent,
}: {
  icon: React.ReactNode;
  number: string;
  title: string;
  text: string;
  accent: string;
}) {
  return (
    <article className={`feature-card feature-${accent} reveal`}>
      <div className="feature-top">
        <div className="feature-icon">{icon}</div>
        <span>{number}</span>
      </div>

      <h3>{title}</h3>
      <p>{text}</p>
      <div className="feature-line" />
    </article>
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="section-eyebrow">
      <i />
      {children}
    </span>
  );
}

function SectionHeading({
  eyebrow,
  title,
  highlight,
  description,
}: {
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
}) {
  return (
    <div className="section-heading reveal">
      <SectionEyebrow>{eyebrow}</SectionEyebrow>
      <h2>
        {title} <strong>{highlight}</strong>
      </h2>
      <p>{description}</p>
      <div className="heading-line" />
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="empty-state">
      <FiActivity />
      <p>{message}</p>
    </div>
  );
}

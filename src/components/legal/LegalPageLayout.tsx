'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface LegalPageData {
    title: string;
    subtitle: string;
    icon: string;
    lastUpdated: string;
    contactEmail: string;
    contactLabel: string;
    sections: Array<{
        id: string;
        title: string;
        icon: string;
        content: any;
    }>;
    navigation: {
        prev: { href: string; title: string };
        next: { href: string; title: string };
    };
}

interface LegalPageLayoutProps {
    data: LegalPageData;
}

export default function LegalPageLayout({ data }: LegalPageLayoutProps) {
    const [activeSection, setActiveSection] = useState(data.sections[0]?.id ?? '');

    useEffect(() => {
        // Fallback scroll-based detection
        const handleScroll = () => {
            const scrollY = window.scrollY;
            const windowHeight = window.innerHeight;
            const triggerPoint = scrollY + windowHeight * 0.3; // 30% from top of viewport

            console.log('Scroll Y:', scrollY, 'Trigger point:', triggerPoint);

            // Find which section should be active
            let foundActiveSection = false;

            for (let i = data.sections.length - 1; i >= 0; i--) {
                const section = data.sections[i];
                if (!section) continue;

                const element = document.getElementById(section.id);
                if (element) {
                    const rect = element.getBoundingClientRect();
                    const elementTop = rect.top + scrollY;

                    console.log(`Section ${section.id}: elementTop=${elementTop}, triggerPoint=${triggerPoint}`);

                    if (elementTop <= triggerPoint) {
                        console.log('Setting active section via scroll:', section.id);
                        setActiveSection(section.id);
                        foundActiveSection = true;
                        return;
                    }
                }
            }

            // If no section is found (e.g., at the top of the page), set the first section as active
            if (!foundActiveSection && data.sections.length > 0 && data.sections[0]) {
                console.log('No section found, setting first section as active:', data.sections[0].id);
                setActiveSection(data.sections[0].id);
            }
        };

        // Set initial active section
        setTimeout(handleScroll, 100);

        // Add scroll listener with throttling
        let ticking = false;
        const throttledScroll = () => {
            if (!ticking) {
                requestAnimationFrame(() => {
                    handleScroll();
                    ticking = false;
                });
                ticking = true;
            }
        };

        window.addEventListener('scroll', throttledScroll, { passive: true });
        return () => window.removeEventListener('scroll', throttledScroll);
    }, [data.sections]);

    const scrollToSection = (sectionId: string) => {
        const element = document.getElementById(sectionId);
        if (element) {
            // Use the scroll-mt-24 class behavior
            element.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    };

    return (
        <div className="min-h-screen bg-gray-900">
            {/* Header */}
            <div className="sticky top-0 z-50 bg-gray-900/80 backdrop-blur-md border-b border-gray-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center space-x-4">
                            <Link
                                href="/"
                                className="flex items-center space-x-2 text-gray-300 hover:text-white transition-colors"
                            >
                                <i className="ri-arrow-left-line w-5 h-5 flex items-center justify-center"></i>
                                <span>Back to Home</span>
                            </Link>
                            <div className="h-6 w-px bg-gray-700"></div>
                            <h1 className="text-xl font-semibold text-white">{data.title}</h1>
                        </div>
                        <div className="flex items-center space-x-2 text-sm text-gray-400">
                            <i className="ri-time-line w-4 h-4 flex items-center justify-center"></i>
                            <span>Last updated: {data.lastUpdated}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex gap-8">
                    {/* Sidebar Navigation */}
                    <div className="w-80 flex-shrink-0">
                        <div className="sticky top-24">
                            {/* Navigation */}
                            <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700 p-6 mb-6">
                                <h3 className="text-lg font-semibold text-white mb-4">Quick Navigation</h3>
                                <div className="text-xs text-gray-500 mb-2">Active: {activeSection}</div>
                                <nav className="space-y-2">
                                    {data.sections.map((section) => (
                                        <NavigationItem
                                            key={section.id}
                                            section={section}
                                            isActive={activeSection === section.id}
                                            onClick={() => {
                                                console.log('Clicking section:', section.id);
                                                setActiveSection(section.id);
                                                scrollToSection(section.id);
                                            }}
                                        />
                                    ))}
                                </nav>
                            </div>

                            {/* Help Box */}
                            <div className="bg-red-500/10 backdrop-blur-sm rounded-xl border border-red-500/20 p-6">
                                <div className="flex items-center space-x-2 mb-3">
                                    <i className="ri-question-line w-5 h-5 flex items-center justify-center text-red-400"></i>
                                    <h4 className="font-semibold text-red-400">Need Help?</h4>
                                </div>
                                <p className="text-sm text-gray-300 mb-4">
                                    Have questions about our {data.title.toLowerCase()}? Our team is here to help.
                                </p>
                                <Link
                                    href={`mailto:${data.contactEmail}`}
                                    className="inline-flex items-center space-x-2 text-sm text-red-400 hover:text-red-300 transition-colors"
                                >
                                    <i className="ri-mail-line w-4 h-4 flex items-center justify-center"></i>
                                    <span>{data.contactLabel}</span>
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 max-w-4xl">
                        {/* Hero Section */}
                        <div className="bg-gradient-to-r from-red-500/20 to-red-600/20 backdrop-blur-sm rounded-2xl border border-red-500/20 p-8 mb-8">
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center space-x-3">
                                    <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
                                        <i className={`${data.icon} w-6 h-6 flex items-center justify-center text-red-400`}></i>
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-bold text-white">{data.title}</h1>
                                        <p className="text-red-400">{data.subtitle}</p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-2 px-3 py-1 bg-red-500/20 rounded-full">
                                    <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
                                    <span className="text-sm text-red-400">Active Policy</span>
                                </div>
                            </div>
                            <p className="text-gray-300 text-lg leading-relaxed">
                                {data.subtitle === "Legal terms governing RepSet usage" &&
                                    "These terms and conditions govern your use of RepSet's gym management platform and related services. Please read them carefully."
                                }
                                {data.subtitle === "Your privacy is our priority" &&
                                    "We are committed to protecting your privacy and ensuring transparency about our data practices. This policy applies to all users of the RepSet platform."
                                }
                                {data.subtitle === "Fair and transparent refund terms" &&
                                    "We want you to be completely satisfied with RepSet. This policy outlines our commitment to fair refunds and the process for requesting them."
                                }
                            </p>
                        </div>

                        {/* Dynamic Content Sections */}
                        <div className="space-y-8">
                            {data.sections.map((section) => (
                                <SectionRenderer key={section.id} section={section} />
                            ))}
                        </div>

                        {/* Footer Navigation */}
                        <div className="mt-12 pt-8 border-t border-gray-700">
                            <div className="flex items-center justify-between">
                                <Link
                                    href={data.navigation.prev.href}
                                    className="flex items-center space-x-2 text-gray-400 hover:text-red-400 transition-colors"
                                >
                                    <i className="ri-arrow-left-line w-4 h-4 flex items-center justify-center"></i>
                                    <span>{data.navigation.prev.title}</span>
                                </Link>
                                <Link
                                    href={data.navigation.next.href}
                                    className="flex items-center space-x-2 text-gray-400 hover:text-red-400 transition-colors"
                                >
                                    <span>{data.navigation.next.title}</span>
                                    <i className="ri-arrow-right-line w-4 h-4 flex items-center justify-center"></i>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Navigation item component to ensure proper re-rendering
function NavigationItem({ section, isActive, onClick }: {
    section: any;
    isActive: boolean;
    onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-all border ${isActive
                ? 'bg-red-500 bg-opacity-20 text-red-400 border-red-500 border-opacity-30 shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-gray-700 hover:bg-opacity-50 border-transparent'
                }`}
        >
            <i className={`${section.icon} w-4 h-4 flex items-center justify-center`}></i>
            <span className="text-sm font-medium">{section.title}</span>
            {isActive && <span className="text-xs text-red-300">●</span>}
        </button>
    );
}

// Section renderer component to handle different content types
function SectionRenderer({ section }: { section: any }) {
    return (
        <section id={section.id} className="scroll-mt-24">
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700 p-8">
                <div className="flex items-center space-x-3 mb-6">
                    <i className={`${section.icon} w-6 h-6 flex items-center justify-center text-red-400`}></i>
                    <h2 className="text-2xl font-bold text-white">{section.title}</h2>
                </div>

                <ContentRenderer content={section.content} />
            </div>
        </section>
    );
}

// Content renderer to handle different content structures
function ContentRenderer({ content }: { content: any }) {
    if (!content) return null;

    return (
        <div className="space-y-6">
            {/* Intro text */}
            {content.intro && (
                <p className="text-gray-300 leading-relaxed">{content.intro}</p>
            )}

            {/* Description */}
            {content.description && (
                <p className="text-gray-300 leading-relaxed">{content.description}</p>
            )}

            {/* Notice/Alert boxes */}
            {content.notice && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                    <h4 className="text-red-400 font-semibold mb-2">{content.notice.title}</h4>
                    <p className="text-gray-300 text-sm">{content.notice.content}</p>
                </div>
            )}

            {/* Principles */}
            {content.principles && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                    <h4 className="text-red-400 font-semibold mb-2">{content.principles.title}</h4>
                    <ul className="text-gray-300 space-y-1">
                        {content.principles.items.map((item: string, index: number) => (
                            <li key={index}>• {item}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Requirements and Scope (Terms page) */}
            {content.requirements && content.scope && (
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <h4 className="text-white font-semibold">{content.requirements.title}</h4>
                        <ul className="text-gray-300 space-y-2 text-sm">
                            {content.requirements.items.map((item: string, index: number) => (
                                <li key={index} className="flex items-center space-x-2">
                                    <i className="ri-check-line w-4 h-4 flex items-center justify-center text-green-400"></i>
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div className="space-y-3">
                        <h4 className="text-white font-semibold">{content.scope.title}</h4>
                        <ul className="text-gray-300 space-y-2 text-sm">
                            {content.scope.items.map((item: string, index: number) => (
                                <li key={index} className="flex items-center space-x-2">
                                    <i className="ri-arrow-right-line w-4 h-4 flex items-center justify-center text-red-400"></i>
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            {/* Service categories */}
            {content.categories && (
                <>
                    <div className="grid md:grid-cols-3 gap-6">
                        {content.categories.map((category: any, index: number) => (
                            <div key={index} className="bg-gray-700/50 rounded-lg p-6">
                                {category.icon && (
                                    <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center mb-4">
                                        <i className={`${category.icon} w-6 h-6 flex items-center justify-center text-red-400`}></i>
                                    </div>
                                )}
                                <h4 className="text-white font-semibold mb-2">{category.title}</h4>
                                <ul className="text-gray-300 text-sm space-y-1">
                                    {category.items.map((item: string, itemIndex: number) => (
                                        <li key={itemIndex}>• {item}</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                    {content.availability && (
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                            <p className="text-gray-300 text-sm">
                                <strong className="text-yellow-400">Service Availability:</strong> {content.availability}
                            </p>
                        </div>
                    )}
                </>
            )}

            {/* Account creation and security */}
            {content.creation && content.security && (
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <h4 className="text-lg font-semibold text-white mb-4">{content.creation.title}</h4>
                        <div className="space-y-3">
                            <p className="text-gray-300 text-sm">{content.creation.description}</p>
                            <ul className="text-gray-300 space-y-2 text-sm">
                                {content.creation.requirements.map((req: string, index: number) => (
                                    <li key={index} className="flex items-center space-x-2">
                                        <i className="ri-check-line w-4 h-4 flex items-center justify-center text-green-400"></i>
                                        <span>{req}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <div>
                        <h4 className="text-lg font-semibold text-white mb-4">{content.security.title}</h4>
                        <div className="space-y-3">
                            <p className="text-gray-300 text-sm">{content.security.description}</p>
                            <ul className="text-gray-300 space-y-2 text-sm">
                                {content.security.requirements.map((req: string, index: number) => (
                                    <li key={index} className="flex items-center space-x-2">
                                        <i className="ri-shield-check-line w-4 h-4 flex items-center justify-center text-red-400"></i>
                                        <span>{req}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* User roles */}
            {content.roles && (
                <div>
                    <h4 className="text-lg font-semibold text-white mb-4">User Roles & Permissions</h4>
                    <div className="grid md:grid-cols-3 gap-4">
                        {content.roles.map((role: any, index: number) => (
                            <div key={index} className={`bg-${role.color}-500/10 border border-${role.color}-500/20 rounded-lg p-4`}>
                                <div className="flex items-center space-x-2 mb-2">
                                    <i className={`${role.icon} w-5 h-5 flex items-center justify-center text-${role.color}-400`}></i>
                                    <h5 className={`text-${role.color}-400 font-semibold`}>{role.name}</h5>
                                </div>
                                <p className="text-gray-300 text-sm">{role.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Prohibited and Expected behavior */}
            {content.prohibited && content.expected && (
                <>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-6">
                            <h4 className="text-red-400 font-semibold mb-3 flex items-center">
                                <i className="ri-close-circle-line w-5 h-5 flex items-center justify-center mr-2"></i>
                                {content.prohibited.title}
                            </h4>
                            <ul className="text-gray-300 space-y-2 text-sm">
                                {content.prohibited.items.map((item: string, index: number) => (
                                    <li key={index}>• {item}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-6">
                            <h4 className="text-green-400 font-semibold mb-3 flex items-center">
                                <i className="ri-check-circle-line w-5 h-5 flex items-center justify-center mr-2"></i>
                                {content.expected.title}
                            </h4>
                            <ul className="text-gray-300 space-y-2 text-sm">
                                {content.expected.items.map((item: string, index: number) => (
                                    <li key={index}>• {item}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    {content.enforcement && (
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                            <p className="text-gray-300 text-sm">
                                <strong className="text-yellow-400">Enforcement:</strong> {content.enforcement}
                            </p>
                        </div>
                    )}
                </>
            )}

            {/* Data collection and protection */}
            {content.collection && content.protection && (
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <h4 className="text-white font-semibold mb-3">{content.collection.title}</h4>
                        <ul className="text-gray-300 space-y-2 text-sm">
                            {content.collection.items.map((item: string, index: number) => (
                                <li key={index} className="flex items-center space-x-2">
                                    <i className="ri-database-line w-4 h-4 flex items-center justify-center text-red-400"></i>
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-semibold mb-3">{content.protection.title}</h4>
                        <ul className="text-gray-300 space-y-2 text-sm">
                            {content.protection.items.map((item: string, index: number) => (
                                <li key={index} className="flex items-center space-x-2">
                                    <i className="ri-shield-check-line w-4 h-4 flex items-center justify-center text-green-400"></i>
                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            {/* Privacy policy link */}
            {content.policyLink && (
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                    <p className="text-gray-300 text-sm">
                        For detailed information about our data practices, please review our
                        <Link href={content.policyLink} className="text-red-400 hover:text-red-300 ml-1">
                            Privacy Policy
                        </Link>.
                    </p>
                </div>
            )}

            {/* Disclaimers and limits */}
            {content.disclaimers && content.limits && (
                <>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-gray-700/50 rounded-lg p-6">
                            <h4 className="text-white font-semibold mb-3">{content.disclaimers.title}</h4>
                            <ul className="text-gray-300 space-y-2 text-sm">
                                {content.disclaimers.items.map((item: string, index: number) => (
                                    <li key={index}>• {item}</li>
                                ))}
                            </ul>
                        </div>
                        <div className="bg-gray-700/50 rounded-lg p-6">
                            <h4 className="text-white font-semibold mb-3">{content.limits.title}</h4>
                            <ul className="text-gray-300 space-y-2 text-sm">
                                {content.limits.items.map((item: string, index: number) => (
                                    <li key={index}>• {item}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    {content.jurisdiction && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                            <p className="text-gray-300 text-sm">
                                <strong className="text-red-400">Important:</strong> {content.jurisdiction}
                            </p>
                        </div>
                    )}
                </>
            )}

            {/* Termination content */}
            {content.user && content.repset && (
                <>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <h4 className="text-white font-semibold mb-3">{content.user.title}</h4>
                            <div className="space-y-3">
                                <p className="text-gray-300 text-sm">{content.user.description}</p>
                                <ul className="text-gray-300 space-y-2 text-sm">
                                    {content.user.terms.map((term: string, index: number) => (
                                        <li key={index} className="flex items-center space-x-2">
                                            <i className="ri-arrow-right-line w-4 h-4 flex items-center justify-center text-red-400"></i>
                                            <span>{term}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                        <div>
                            <h4 className="text-white font-semibold mb-3">{content.repset.title}</h4>
                            <div className="space-y-3">
                                <p className="text-gray-300 text-sm">{content.repset.description}</p>
                                <ul className="text-gray-300 space-y-2 text-sm">
                                    {content.repset.terms.map((term: string, index: number) => (
                                        <li key={index} className="flex items-center space-x-2">
                                            <i className="ri-arrow-right-line w-4 h-4 flex items-center justify-center text-red-400"></i>
                                            <span>{term}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                    {content.postTermination && (
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                            <h4 className="text-yellow-400 font-semibold mb-2">{content.postTermination.title}</h4>
                            <p className="text-gray-300 text-sm">{content.postTermination.content}</p>
                        </div>
                    )}
                </>
            )}

            {/* Information sharing circumstances */}
            {content.circumstances && (
                <div className="space-y-4">
                    {content.circumstances.map((circumstance: any, index: number) => (
                        <div key={index} className="flex items-start space-x-3 p-4 bg-gray-700/50 rounded-lg">
                            <i className={`${circumstance.icon} w-5 h-5 flex items-center justify-center text-red-400 mt-1`}></i>
                            <div>
                                <h4 className="font-semibold text-white mb-1">{circumstance.title}</h4>
                                <p className="text-gray-300 text-sm">{circumstance.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Security measures */}
            {content.measures && (
                <div className="grid md:grid-cols-3 gap-6">
                    {content.measures.map((measure: any, index: number) => (
                        <div key={index} className="text-center p-6 bg-gray-700/50 rounded-lg">
                            <i className={`${measure.icon} w-12 h-12 flex items-center justify-center text-red-400 mb-3 mx-auto`}></i>
                            <h3 className="font-semibold mb-2 text-white">{measure.title}</h3>
                            <p className="text-gray-300 text-sm">{measure.description}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* User rights */}
            {content.rights && (
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        {content.rights.slice(0, 3).map((right: any, index: number) => (
                            <div key={index} className="flex items-center space-x-3 p-4 bg-gray-700/50 rounded-lg">
                                <i className={`${right.icon} w-5 h-5 flex items-center justify-center text-red-400`}></i>
                                <span className="font-medium text-white">{right.title}</span>
                            </div>
                        ))}
                    </div>
                    <div className="space-y-4">
                        {content.rights.slice(3).map((right: any, index: number) => (
                            <div key={index} className="flex items-center space-x-3 p-4 bg-gray-700/50 rounded-lg">
                                <i className={`${right.icon} w-5 h-5 flex items-center justify-center text-red-400`}></i>
                                <span className="font-medium text-white">{right.title}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Cookie types */}
            {content.types && (
                <div className="grid md:grid-cols-3 gap-4">
                    {content.types.map((type: any, index: number) => (
                        <div key={index} className="p-4 bg-gray-700/50 rounded-lg">
                            <h4 className="font-semibold text-red-400 mb-2">{type.title}</h4>
                            <p className="text-gray-300 text-sm">{type.description}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* Contact information */}
            {content.contact && (
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <h4 className="text-lg font-semibold text-white mb-4">Get in Touch</h4>
                        <div className="space-y-4">
                            {content.contact.email && (
                                <div className="flex items-center space-x-3">
                                    <i className="ri-mail-line w-5 h-5 flex items-center justify-center text-red-400"></i>
                                    <div>
                                        <p className="text-white font-medium">Email Support</p>
                                        <a href={`mailto:${content.contact.email}`} className="text-red-400 hover:text-red-300 transition-colors">
                                            {content.contact.email}
                                        </a>
                                    </div>
                                </div>
                            )}
                            {content.contact.phone && (
                                <div className="flex items-center space-x-3">
                                    <i className="ri-phone-line w-5 h-5 flex items-center justify-center text-red-400"></i>
                                    <div>
                                        <p className="text-white font-medium">Phone Support</p>
                                        <p className="text-gray-400">{content.contact.phone}</p>
                                    </div>
                                </div>
                            )}
                            {content.contact.hours && (
                                <div className="flex items-center space-x-3">
                                    <i className="ri-time-line w-5 h-5 flex items-center justify-center text-red-400"></i>
                                    <div>
                                        <p className="text-white font-medium">Business Hours</p>
                                        <p className="text-gray-400">{content.contact.hours}</p>
                                    </div>
                                </div>
                            )}
                            {content.contact.support && (
                                <div className="flex items-center space-x-3">
                                    <i className="ri-customer-service-line w-5 h-5 flex items-center justify-center text-red-400"></i>
                                    <div>
                                        <p className="text-white font-medium">Support Center</p>
                                        <p className="text-gray-400">{content.contact.support}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    {content.links && (
                        <div>
                            <h4 className="text-lg font-semibold text-white mb-4">Quick Links</h4>
                            <div className="space-y-3">
                                {content.links.map((link: any, index: number) => (
                                    <Link
                                        key={index}
                                        href={link.href}
                                        className="flex items-center space-x-2 text-red-400 hover:text-red-300 transition-colors"
                                    >
                                        <i className={`${link.icon} w-4 h-4 flex items-center justify-center`}></i>
                                        <span>{link.title}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Eligible/Not eligible for refunds */}
            {content.eligible && content.notEligible && (
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-6">
                        <h4 className="text-green-400 font-semibold mb-3 flex items-center">
                            <i className="ri-check-line w-5 h-5 flex items-center justify-center mr-2"></i>
                            {content.eligible.title}
                        </h4>
                        <ul className="text-gray-300 space-y-2 text-sm">
                            {content.eligible.items.map((item: string, index: number) => (
                                <li key={index}>• {item}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-6">
                        <h4 className="text-red-400 font-semibold mb-3 flex items-center">
                            <i className="ri-close-line w-5 h-5 flex items-center justify-center mr-2"></i>
                            {content.notEligible.title}
                        </h4>
                        <ul className="text-gray-300 space-y-2 text-sm">
                            {content.notEligible.items.map((item: string, index: number) => (
                                <li key={index}>• {item}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            )}

            {/* Process steps */}
            {content.steps && (
                <div className="grid md:grid-cols-2 gap-8">
                    <div>
                        <h4 className="text-lg font-semibold text-white mb-4">Step-by-Step Process</h4>
                        <div className="space-y-4">
                            {content.steps.map((step: any, index: number) => (
                                <div key={index} className="flex items-start space-x-3">
                                    <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                                        <span className="text-red-400 text-sm font-semibold">{step.step}</span>
                                    </div>
                                    <div>
                                        <h5 className="text-white font-medium">{step.title}</h5>
                                        <p className="text-gray-400 text-sm">{step.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    {content.requirements && (
                        <div>
                            <h4 className="text-lg font-semibold text-white mb-4">{content.requirements.title}</h4>
                            <div className="bg-gray-700/50 rounded-lg p-4">
                                <ul className="text-gray-300 space-y-2 text-sm">
                                    {content.requirements.items.map((item: string, index: number) => (
                                        <li key={index} className="flex items-center space-x-2">
                                            <i className="ri-check-line w-4 h-4 flex items-center justify-center text-green-400"></i>
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Timeline phases */}
            {content.phases && (
                <div className="grid md:grid-cols-3 gap-6">
                    {content.phases.map((phase: any, index: number) => (
                        <div key={index} className="text-center">
                            <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                                <i className={`${phase.icon} w-8 h-8 flex items-center justify-center text-red-400`}></i>
                            </div>
                            <h4 className="text-white font-semibold mb-2">{phase.title}</h4>
                            <p className="text-gray-400 text-sm">{phase.duration}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* Partial refunds and enterprise */}
            {content.partial && (
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-6">
                    <h4 className="text-yellow-400 font-semibold mb-3">{content.partial.title}</h4>
                    <p className="text-gray-300 mb-3">{content.partial.description}</p>
                    <ul className="text-gray-300 space-y-1 text-sm">
                        {content.partial.items.map((item: string, index: number) => (
                            <li key={index}>• {item}</li>
                        ))}
                    </ul>
                </div>
            )}

            {content.enterprise && (
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-6">
                    <h4 className="text-blue-400 font-semibold mb-3">{content.enterprise.title}</h4>
                    <p className="text-gray-300 text-sm">{content.enterprise.description}</p>
                </div>
            )}

            {/* Notifications */}
            {content.notifications && (
                <>
                    <ul className="text-gray-300 space-y-2">
                        {content.notifications.map((notification: string, index: number) => (
                            <li key={index} className="flex items-center space-x-2">
                                <i className="ri-mail-line w-4 h-4 flex items-center justify-center text-red-400"></i>
                                <span>{notification}</span>
                            </li>
                        ))}
                    </ul>
                    {content.notice && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mt-6">
                            <p className="text-gray-300 text-sm">
                                <strong className="text-red-400">Important:</strong> {content.notice}
                            </p>
                        </div>
                    )}
                </>
            )}

            {/* Dispute options */}
            {content.options && (
                <>
                    <div className="grid md:grid-cols-2 gap-6">
                        {content.options.map((option: any, index: number) => (
                            <div key={index} className="bg-gray-700/50 rounded-lg p-6">
                                <h4 className="text-white font-semibold mb-3">{option.title}</h4>
                                <p className="text-gray-300 text-sm mb-3">{option.description}</p>
                                <div className="flex items-center space-x-2 text-red-400">
                                    <i className={`${option.icon} w-4 h-4 flex items-center justify-center`}></i>
                                    <span className="text-sm">{option.duration || option.feature}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                    {content.commitment && (
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                            <p className="text-gray-300 text-sm">
                                <strong className="text-blue-400">Note:</strong> {content.commitment}
                            </p>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
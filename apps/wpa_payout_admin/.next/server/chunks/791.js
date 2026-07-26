"use strict";
exports.id = 791;
exports.ids = [791];
exports.modules = {

/***/ 7791:
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   L: () => (/* binding */ AdminShell)
/* harmony export */ });
/* harmony import */ var react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(6786);
/* harmony import */ var react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__);
/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(8038);
/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(react__WEBPACK_IMPORTED_MODULE_1__);
/* harmony import */ var next_link__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(4417);
/* harmony import */ var next_link__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(next_link__WEBPACK_IMPORTED_MODULE_2__);
/* harmony import */ var next_navigation__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(8999);
/* harmony import */ var next_navigation__WEBPACK_IMPORTED_MODULE_3___default = /*#__PURE__*/__webpack_require__.n(next_navigation__WEBPACK_IMPORTED_MODULE_3__);
/* harmony import */ var _context_AuthContext__WEBPACK_IMPORTED_MODULE_4__ = __webpack_require__(5682);
/* harmony import */ var react_bootstrap_Button__WEBPACK_IMPORTED_MODULE_5__ = __webpack_require__(9648);
/* harmony import */ var react_bootstrap_Button__WEBPACK_IMPORTED_MODULE_5___default = /*#__PURE__*/__webpack_require__.n(react_bootstrap_Button__WEBPACK_IMPORTED_MODULE_5__);
/* __next_internal_client_entry_do_not_use__ AdminShell auto */ 





function AdminShell({ children, pageTitle, requiredRole, requiredCountry }) {
    const { user, loading, signOut } = (0,_context_AuthContext__WEBPACK_IMPORTED_MODULE_4__/* .useAdminAuth */ .J)();
    const pathname = (0,next_navigation__WEBPACK_IMPORTED_MODULE_3__.usePathname)();
    if (loading) {
        return /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("div", {
            className: "vh-100 d-flex align-items-center justify-content-center bg-light",
            children: /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                className: "text-center",
                children: [
                    /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("div", {
                        className: "spinner-border text-primary",
                        role: "status"
                    }),
                    /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("p", {
                        className: "mt-2 text-muted small",
                        children: "Loading session authorization..."
                    })
                ]
            })
        });
    }
    if (!user) {
        return null; // AuthProvider handles redirect to /auth/sign-in
    }
    // Authorization Check
    if (requiredRole && !user.roles.includes(requiredRole) && !user.roles.includes("GLOBAL_SUPER_ADMIN")) {
        return /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx(AdminShell, {
            pageTitle: pageTitle,
            children: /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                className: "alert alert-danger p-4 text-center my-5 shadow-sm",
                children: [
                    /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("h5", {
                        className: "fw-bold",
                        children: "Permission Denied"
                    }),
                    /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("p", {
                        className: "mb-0 small",
                        children: [
                            "Your assigned roles (",
                            user.roles.join(", "),
                            ") do not grant permission to view this module (",
                            requiredRole,
                            " required)."
                        ]
                    })
                ]
            })
        });
    }
    if (requiredCountry && !user.countryScopes.includes(requiredCountry) && !user.countryScopes.includes("*")) {
        return /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx(AdminShell, {
            pageTitle: pageTitle,
            children: /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                className: "alert alert-warning p-4 text-center my-5 shadow-sm",
                children: [
                    /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("h5", {
                        className: "fw-bold",
                        children: "Country Scope Violation"
                    }),
                    /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("p", {
                        className: "mb-0 small",
                        children: [
                            "Your country scopes (",
                            user.countryScopes.join(", "),
                            ") do not permit access to region ",
                            requiredCountry,
                            "."
                        ]
                    })
                ]
            })
        });
    }
    const menuItems = [
        {
            label: "Dashboard",
            path: "/dashboard"
        },
        {
            label: "Withdrawals",
            path: "/withdrawals"
        },
        {
            label: "Payout Orders",
            path: "/payout-orders"
        },
        {
            label: "Payout Batches",
            path: "/payout-batches"
        },
        {
            label: "Approvals",
            path: "/approvals"
        },
        {
            label: "Beneficiaries",
            path: "/beneficiaries"
        },
        {
            label: "Payout Methods",
            path: "/payout-methods"
        },
        {
            label: "Compliance",
            path: "/compliance"
        },
        {
            label: "Risk Reviews",
            path: "/risk-reviews"
        },
        {
            label: "Schedules",
            path: "/schedules"
        },
        {
            label: "Providers",
            path: "/providers"
        },
        {
            label: "Provider Health",
            path: "/provider-health"
        },
        {
            label: "Provider Credentials",
            path: "/provider-credentials"
        },
        {
            label: "Country Routing",
            path: "/country-routing"
        },
        {
            label: "Fees & Limits",
            path: "/fees-limits"
        },
        {
            label: "Ledger",
            path: "/ledger"
        },
        {
            label: "Reconciliation",
            path: "/reconciliation"
        },
        {
            label: "Reports",
            path: "/reports"
        },
        {
            label: "Notifications",
            path: "/notifications"
        },
        {
            label: "Admin Users",
            path: "/admin-users"
        },
        {
            label: "Roles & Permissions",
            path: "/roles-permissions"
        },
        {
            label: "Audit Logs",
            path: "/audit-logs"
        },
        {
            label: "Security Events",
            path: "/security-events"
        },
        {
            label: "System Settings",
            path: "/system-settings"
        }
    ];
    return /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
        className: "d-flex vh-100 overflow-hidden",
        children: [
            /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                className: "bg-dark text-white p-3 d-flex flex-column justify-content-between",
                style: {
                    width: "260px",
                    minWidth: "260px"
                },
                children: [
                    /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                        className: "overflow-auto",
                        children: [
                            /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("div", {
                                className: "py-2 mb-3 border-bottom border-secondary text-center",
                                children: /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("h5", {
                                    className: "fw-bold text-primary mb-0",
                                    children: "WPA PAYOUT ADMIN"
                                })
                            }),
                            /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("ul", {
                                className: "nav nav-pills flex-column mb-auto",
                                children: menuItems.map((item)=>{
                                    const isActive = pathname === item.path;
                                    return /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("li", {
                                        className: "nav-item mb-1",
                                        children: /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx((next_link__WEBPACK_IMPORTED_MODULE_2___default()), {
                                            href: item.path,
                                            className: `nav-link text-truncate ${isActive ? "active bg-primary text-white" : "text-white-50"}`,
                                            children: item.label
                                        })
                                    }, item.path);
                                })
                            })
                        ]
                    }),
                    /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("div", {
                        className: "border-top border-secondary pt-3 mt-auto",
                        children: /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                            className: "d-flex align-items-center justify-content-between",
                            children: [
                                /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                                    className: "small text-truncate me-2",
                                    children: [
                                        /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("div", {
                                            className: "fw-bold text-truncate",
                                            children: user.name
                                        }),
                                        /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("div", {
                                            className: "text-muted small text-truncate",
                                            children: user.roles[0] || "User"
                                        }),
                                        /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                                            className: "text-primary small",
                                            style: {
                                                fontSize: "10px"
                                            },
                                            children: [
                                                "Scopes: ",
                                                user.countryScopes.join(", "),
                                                " / ",
                                                user.sourceAppScopes.join(", ")
                                            ]
                                        })
                                    ]
                                }),
                                /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx((react_bootstrap_Button__WEBPACK_IMPORTED_MODULE_5___default()), {
                                    size: "sm",
                                    variant: "outline-danger",
                                    onClick: signOut,
                                    children: "Sign Out"
                                })
                            ]
                        })
                    })
                ]
            }),
            /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                className: "flex-grow-1 d-flex flex-column overflow-auto",
                children: [
                    /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("header", {
                        className: "navbar navbar-expand-lg navbar-light bg-white border-bottom px-4 py-3 shadow-sm d-flex justify-content-between",
                        children: [
                            /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("div", {
                                children: /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("h5", {
                                    className: "mb-0 fw-bold text-dark",
                                    children: pageTitle
                                })
                            }),
                            /*#__PURE__*/ (0,react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxs)("div", {
                                className: "text-muted small",
                                children: [
                                    "Navigation: ",
                                    /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("span", {
                                        className: "text-primary",
                                        children: pageTitle
                                    })
                                ]
                            })
                        ]
                    }),
                    /*#__PURE__*/ react_jsx_runtime__WEBPACK_IMPORTED_MODULE_0__.jsx("main", {
                        className: "p-4 flex-grow-1 bg-light",
                        children: children
                    })
                ]
            })
        ]
    });
}


/***/ })

};
;
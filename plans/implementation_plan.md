# Auth and Onboarding Flow Implementation Plan

This plan details the steps required to implement the new signup and onboarding flow, including mock-backend endpoint creation, frontend auth guard routing, and the dedicated Onboarding and Pending Approval pages.

## Proposed Changes

### 1. Mock Backend ([mock-backend/server.js](file:///c:/Users/Formu/OneDrive/Documents/Projects/convert-text/mock-backend/server.js))
*   **[MODIFY] `/auth/login`**: Update the mock login response to always return a user with `onboarding_status: "complete"`.
*   **[NEW] `/registration`**: Add a new POST endpoint that accepts `{ email, username, password }` and returns the same user object with `onboarding_status: "incomplete"`.
*   **[MODIFY] `/agents`**: Update the agents array to perfectly match the provided JSON which includes the `onboarding_schema` arrays.
*   **[NEW] `/projects/all`**: Add a GET endpoint returning a predefined list of running projects with `project_id`, `name`, and `mcp_agent_ids`.
*   **[NEW] Onboarding Submission Endpoint**: Add a POST endpoint (e.g., `/auth/submit-onboarding`) that toggles the mock user's `onboarding_status` to `"pending_approval"`. Inside this endpoint, a 5-second `setTimeout` will simulate admin approval, automatically switching the user to `"complete"`.

---

### 2. Frontend Authentication & Routing
*   **[MODIFY] `src/types.ts`**: Update the [User](file:///c:/Users/Formu/OneDrive/Documents/Projects/convert-text/src/lib/api.ts#61-70) object interface to include `onboarding_status`, `mcp_agents_ids`, and `project_ids`.
*   **[NEW] `src/pages/SignupPage.tsx`**: Duplicate [LoginPage.tsx](file:///c:/Users/Formu/OneDrive/Documents/Projects/convert-text/src/pages/LoginPage.tsx) design, adjusting copy from "Sign In" to "Sign Up". Modify the form to include an `Email` field and hit the new `/registration` endpoint.
*   **[MODIFY] [src/App.tsx](file:///c:/Users/Formu/OneDrive/Documents/Projects/convert-text/src/App.tsx)**: Update the [ProtectedRoute](file:///c:/Users/Formu/OneDrive/Documents/Projects/convert-text/src/App.tsx#8-12) component to check `useAuthStore().user.onboarding_status`:
    *   If `incomplete`, force redirect to `/onboarding`.
    *   If `pending_approval`, force redirect to `/pending-approval`.
    *   If `complete`, allow access to `/` and block access to `/onboarding`.

---

### 3. Frontend Onboarding Flow
*   **[NEW] `src/pages/PendingApprovalPage.tsx`**: A simple splash page indicating the account is awaiting admin approval. It will poll `/auth/me` (or similar) every 2 seconds to check if status has flipped to `"complete"` due to the 5-second mock backend timer.
*   **[NEW] `src/pages/OnboardingPage.tsx`**: Implement the layout according to the wireframe below. 

## Onboarding Page Wireframe

```text
=============================================================================
[ KineticAI Logo ]                                      [ User Profile/Logout ]
=============================================================================

                   Welcome to KineticAI. Let's get you set up.
              Please select a project to join or create a new one.

    +--------------------------------+--------------------------------+
    |      JOIN EXISTING PROJECT     |      CREATE NEW PROJECT        |   <-- TABS
    +--------------------------------+--------------------------------+

########################## (IF JOIN EXISTING SELECTED) ########################
 Search Projects... [_______________]

 +------------------------------------------+
 | Alpha Project                            |
 | Agents: DQ, SME                          |  [ JOIN ]
 +------------------------------------------+

 +------------------------------------------+
 | Beta Project                             |
 | Agents: OPS                              |  [ JOIN ]
 +------------------------------------------+

########################### (IF CREATE NEW SELECTED) ##########################

 Project Name: [ ____________________ ]

 Select Agents for your project:
 
 [x] DQ (Database Quality)
     Database Management System: [ MySQL (v) ]
     Database Name:              [ _______ ]
     Database Host:              [ _______ ]
     Database Username:          [ _______ ]
     Database Password:          [ ******* ]
     Database Port:              [ _______ ]

 [ ] OPS (Service Management)
     (Agent description appears here)
     
     Username:                   [ _______ ]
     Password:                   [ ******* ]

 [ ] SME (Project SME)
     (Agent description appears here)

                                               [ CREATE PROJECT ]
```

## Verification Plan

### Automated/Mock Tests
1. Hit `POST /registration` via the `SignupPage`, verifying the response is valid and the user is redirected to `/onboarding`.
2. Inspect the mock backend console logs to verify that hitting the onboarding submission successfully triggers the 5-second approval timer.

### Manual Verification
1. Open the dev server in the browser. 
2. Register a new user at `/signup`.
3. Verify the app redirects to `/onboarding`. Attempt to navigate to `/` and ensure it prevents access until onboarding is completed.
4. From `/onboarding`, create a project by selecting agents and filling out the dynamic schemas.
5. Submit the form, verifying redirection to `/pending-approval`.
6. Wait 5 seconds to observe the client polling logic automatically redirect to the `/` root chat page.

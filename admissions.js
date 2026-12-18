


// ======================================
// SUPABASE CONNECTION
// ======================================

const SUPABASE_URL = "https://iahddvxkrhbordfvnskj.supabase.co";

const SUPABASE_KEY = "sb_publishable_pUTpWcVstgQ38FJls_MLmA_bCbDD1fN";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// ======================================
// ADMISSIONS FORM
// ======================================

const admissionsForm = document.getElementById("admissionsForm");
const admissionSuccess = document.getElementById("admissionSuccess");

if (admissionsForm && admissionSuccess) {

    // Clear validation messages when the parent edits a field
    Object.values(admissionsForm.elements).forEach(field => {
        if (typeof field.setCustomValidity !== "function") return;

        field.addEventListener("input", () => field.setCustomValidity(""));
        field.addEventListener("change", () => field.setCustomValidity(""));
    });

    admissionsForm.addEventListener("submit", async event => {

        event.preventDefault();

        if (!admissionsForm.reportValidity()) return;

        const fields = {
            pupil_name: admissionsForm.elements.namedItem("pupil_name"),
            dob: admissionsForm.elements.namedItem("dob"),
            class_grade: admissionsForm.elements.namedItem("class_grade"),
            program_type: admissionsForm.elements.namedItem("program_type"),
            parent_name: admissionsForm.elements.namedItem("parent_name"),
            phone: admissionsForm.elements.namedItem("phone"),
            email: admissionsForm.elements.namedItem("email"),
            notes: admissionsForm.elements.namedItem("notes")
        };

        const value = name => fields[name]?.value.trim() ?? "";

        // Check that required form fields exist
        const missingField = Object.entries(fields)
            .find(([name, field]) => !field && name !== "notes");

        if (missingField) {
            alert("A required admissions form field is missing: " + missingField[0]);
            return;
        }

        // Validate information
        const checks = [
            [fields.pupil_name, value("pupil_name").length >= 2, "Pupil's name is too short."],
            [fields.pupil_name, value("pupil_name").length <= 80, "Pupil's name is too long."],
            [fields.parent_name, value("parent_name").length >= 2, "Parent's name is too short."],
            [fields.parent_name, value("parent_name").length <= 80, "Parent's name is too long."],
            [fields.phone, value("phone").length >= 7, "Phone number is too short."],
            [fields.phone, value("phone").length <= 20, "Phone number is too long."],
            [fields.notes, value("notes").length <= 1000, "Additional notes cannot exceed 1,000 characters."]
        ];

        const failedCheck = checks.find(([, passed]) => !passed);

        if (failedCheck) {
            const [field, , message] = failedCheck;
            field.setCustomValidity(message);
            field.reportValidity();
            return;
        }

        // Check the Formspree address
        const endpoint = admissionsForm.action;

        try {
            if (!endpoint || new URL(endpoint).hostname !== "formspree.io") {
                throw new Error("The Formspree endpoint is missing or incorrect.");
            }
        } catch (error) {
            alert("Please check the admissions form's Formspree connection.");
            return;
        }

        const submitButton = admissionsForm.querySelector('[type="submit"]');

        if (submitButton) submitButton.disabled = true;

        // Prepare application information for Supabase
        const application = {
            student_name: value("pupil_name"),
            date_of_birth: value("dob"),
            class_applying_for: value("class_grade"),
            day_or_boarding: value("program_type"),
            parent_guardian_name: value("parent_name"),
            contact_number: value("phone"),
            parent_email: value("email"),
            notes: value("notes"),
            application_status: "pending"
        };

        let savedToSupabase = false;

        try {

            // STEP 1: Save application in Supabase
            const { error } = await supabaseClient
                .from("admission_applications")
                .insert([application]);

            if (error) throw error;

            savedToSupabase = true;

            // STEP 2: Send application through Formspree
            const formResponse = await fetch(endpoint, {
                method: "POST",
                body: new FormData(admissionsForm),
                headers: {
                    Accept: "application/json"
                }
            });

            if (!formResponse.ok) {
                throw new Error("Email notification could not be sent.");
            }

            // STEP 3: Show success message
            admissionsForm.reset();
            admissionsForm.style.display = "none";

            admissionSuccess.style.display = "block";

        } catch (error) {

            console.error("Admissions submission error:", error);

            if (savedToSupabase) {

                // Application is saved even though email failed
                admissionsForm.style.display = "none";

                admissionSuccess.textContent =
                    "Your application has been saved successfully. The school email notification could not be sent. Please contact the school if necessary.";

                admissionSuccess.style.display = "block";

            } else {

                alert(
                    "Your application could not be saved. Please check your connection and try again."
                );

            }

        } finally {

            if (submitButton) submitButton.disabled = false;

        }

    });
}


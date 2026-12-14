import moment from "moment";

export const getFormattedDate = (date: Date | string) => {
    const dateformats =[
        moment.ISO_8601,   // Handles "2025-02-14T19:18:09.013Z"
        "DD/MM/YYYY",      // Handles "21/02/2025"
        "DD-MM-YYYY",      // Handles "22-12-2025"
        "DD MMM , YYYY",   // Handles "20 Feb , 2025"
        "YYYY/MM/DD",      // Handles "2025/02/14"
        "YYYY-MM-DD",      // Handles "2025-02-14"
        "MM/DD/YYYY",      // Handles "02/14/2025" (US format)
        "MMMM D, YYYY",    // Handles "February 14, 2025"
        "MMM D, YYYY",     // Handles "Feb 14, 2025"
        "D MMM YYYY",      // Handles "14 Feb 2025" (without comma)
        "ddd MMM DD YYYY HH:mm:ss [GMT]ZZ" // Handles "Fri Oct 10 2025 17:45:54 GMT+0530"
    ];
    
    if (!date) return "-";

    // Handle MongoDB Date objects
    if (date instanceof Date) {
        return moment(date).format("DD MMM , YYYY");
    }

    // Handle string dates
    const parsedDate = moment(date, dateformats, true);
    
    // If moment can't parse it, try creating a new Date object
    if (!parsedDate.isValid()) {
        const jsDate = new Date(date);
        if (!isNaN(jsDate.getTime())) {
            return moment(jsDate).format("DD MMM , YYYY");
        }
        return "Invalid Date";
    }
    
    return parsedDate.format("DD MMM , YYYY");
};

export const getFormattedDateTime = (date: Date | string) => {
    if (!date) return "-";
    try {
        const m = moment(date);
        if (m.isValid()) {
            return m.format("DD MMM YYYY, hh:mm A");
        }
        return String(date);
    } catch {
        return "-";
    }
};

export const getEmailValidationError = (rawEmail?: string | null): string => {
    const email = String(rawEmail || "").trim();
    if (!email) return "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        return "Please enter a valid email address (e.g. name@gmail.com)";
    }
    const domain = email.split("@")[1]?.toLowerCase() || "";
    const typoSuggestions: Record<string, string> = {
        "gmall.com": "gmail.com",
        "gmai.com": "gmail.com",
        "gmil.com": "gmail.com",
        "gnail.com": "gmail.com",
        "gamil.com": "gmail.com",
        "gmail.co": "gmail.com",
        "gmail.cm": "gmail.com",
        "yaho.com": "yahoo.com",
        "yahooo.com": "yahoo.com",
        "hotmal.com": "hotmail.com",
        "outlok.com": "outlook.com",
    };
    if (typoSuggestions[domain]) {
        return `Invalid email domain "${domain}". Did you mean ${typoSuggestions[domain]}?`;
    }
    return "";
};

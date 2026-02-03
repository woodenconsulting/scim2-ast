import { assert, describe, it } from "vitest";
import { filter, parse } from "../src";

describe("filter", () => {
    it("end to end or condition", () => {
        const f = filter(parse(`userName eq "test1@example.com" or userName eq "test2@example.com"`));
        const users = [
            { userName: "test1@example.com" },
            { userName: "test2@example.com" }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, users);
    });
    it("end to end and condition", () => {
        const f = filter(parse(`userName eq "test1@example.com" and id eq "id_1"`));
        const users = [
            { userName: "test1@example.com", id: "id_1" },
            { userName: "test2@example.com", id: "id_2" }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, [users[0]]);
    });
    it("end to end shielding backslash in quotes", () => {
        const f = filter(parse(`userName eq "domain\\user.name"`));
        const users = [
            { userName: "domain\\user.name" }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, users);
    });
    it("end to end in condition", () => {
        const f = filter(parse(`userName in ["test1@example.com", "test2@example.com"]`));
        const users = [
            { userName: "test1@example.com" },
            { userName: "test3@example.com" }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, [users[0]]);
    });
    it("end to end nin condition", () => {
        const f = filter(parse(`userName nin ["test1@example.com", "test2@example.com"]`));
        const users = [
            { userName: "test1@example.com" },
            { userName: "test3@example.com" }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, [users[1]]);
    });
    it("end to end any condition", () => {
        const f = filter(parse(`roles any ["Editor", "Author"]`));
        const users = [
            { roles: ["Editor", "Viewer"] },
            { roles: ["Viewer"] }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, [users[0]]);
    });
    it("end to end all condition", () => {
        const f = filter(parse(`tags all ["beta", "internal"]`));
        const users = [
            { tags: ["beta", "internal", "release"] },
            { tags: ["beta"] },
            { tags: ["internal"] }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, [users[0]]);
    });

    it("eq operator with array property (match)", () => {
        const f = filter(parse(`roles eq "admin"`));
        const users = [
            { roles: ["admin", "user"] },
            { roles: ["user"] }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, [users[0]]);
    });

    it("eq operator with array property (no match)", () => {
        const f = filter(parse(`roles eq "superadmin"`));
        const users = [
            { roles: ["admin", "user"] },
            { roles: ["user"] }
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, []);
    });

    it("pr operator with empty array", () => {
        const f = filter(parse(`roles pr`));
        const users = [
            { roles: [] },
            { roles: ["admin"] },
            { other: "value" } // roles undefined
        ];
        const ret = users.filter(f);
        assert.deepEqual(ret, [users[1]]);
    });
});

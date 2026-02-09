import { expect, test } from 'vitest';
import { toMongo } from '../src/index';

// Standard Operators
test('eq', () => {
    expect(toMongo('userName eq "bjensen"')).toEqual({ userName: { $eq: "bjensen" } });
});

test('ne', () => {
    expect(toMongo('userName ne "bjensen"')).toEqual({ userName: { $ne: "bjensen" } });
});

test('co', () => {
    expect(toMongo('userName co "jen"')).toEqual({ userName: { $regex: "jen" } });
});

test('sw', () => {
    expect(toMongo('userName sw "b"')).toEqual({ userName: { $regex: "^b" } });
});

test('ew', () => {
    expect(toMongo('userName ew "n"')).toEqual({ userName: { $regex: "n$" } });
});

test('gt', () => {
    expect(toMongo('meta.lastModified gt "2011-05-13T04:42:34Z"')).toEqual({
        "meta.lastModified": { $gt: "2011-05-13T04:42:34Z" }
    });
});

test('ge', () => {
    expect(toMongo('meta.lastModified ge "2011-05-13T04:42:34Z"')).toEqual({
        "meta.lastModified": { $gte: "2011-05-13T04:42:34Z" }
    });
});

test('lt', () => {
    expect(toMongo('meta.lastModified lt "2011-05-13T04:42:34Z"')).toEqual({
        "meta.lastModified": { $lt: "2011-05-13T04:42:34Z" }
    });
});

test('le', () => {
    expect(toMongo('meta.lastModified le "2011-05-13T04:42:34Z"')).toEqual({
        "meta.lastModified": { $lte: "2011-05-13T04:42:34Z" }
    });
});

test('pr', () => {
    expect(toMongo('title pr')).toEqual({ title: { $exists: true } });
});

// Logical Operators
test('and', () => {
    expect(toMongo('title pr and userType eq "Employee"')).toEqual({
        $and: [
            { title: { $exists: true } },
            { userType: { $eq: "Employee" } }
        ]
    });
});

test('or', () => {
    expect(toMongo('title pr or userType eq "Employee"')).toEqual({
        $or: [
            { title: { $exists: true } },
            { userType: { $eq: "Employee" } }
        ]
    });
});

test('not (simple)', () => {
    expect(toMongo('not (userType eq "Employee")')).toEqual({
        userType: { $ne: "Employee" }
    });
});

test('not (pr)', () => {
    expect(toMongo('not (title pr)')).toEqual({
        title: { $exists: false }
    });
});

test('not (complex)', () => {
    expect(toMongo('not (meta.lastModified gt "2011-05-13T04:42:34Z")')).toEqual({
        "meta.lastModified": { $not: { $gt: "2011-05-13T04:42:34Z" } }
    });
});

// Extended Operators
test('in', () => {
    expect(toMongo('userType in ["Employee", "Contractor"]')).toEqual({
        userType: { $in: ["Employee", "Contractor"] }
    });
});

test('nin', () => {
    expect(toMongo('userType nin ["Guest", "External"]')).toEqual({
        userType: { $nin: ["Guest", "External"] }
    });
});

test('any', () => {
    expect(toMongo('roles any ["admin", "root"]')).toEqual({
        roles: { $in: ["admin", "root"] }
    });
});

test('all', () => {
    expect(toMongo('roles all ["admin", "editor"]')).toEqual({
        roles: { $all: ["admin", "editor"] }
    });
});

test('regexp', () => {
    expect(toMongo('userName regexp "^[a-z]+$"')).toEqual({
        userName: { $regex: "^[a-z]+$" }
    });
});

// Complex Scenarios
test('nested path', () => {
    expect(toMongo('userType eq "Employee" and (emails co "example.com" or emails.value co "example.org")')).toEqual({
        $and: [
            { userType: { $eq: "Employee" } },
            {
                $or: [
                    { emails: { $regex: "example\\.com" } },
                    { "emails.value": { $regex: "example\\.org" } }
                ]
            }
        ]
    });
});

test('value path', () => {
    expect(toMongo('emails[type eq "work"]')).toEqual({
        emails: { $elemMatch: { type: { $eq: "work" } } }
    });
});

test('value path with and', () => {
    expect(toMongo('emails[type eq "work" and value co "@example.com"]')).toEqual({
        emails: { $elemMatch: { $and: [{ type: { $eq: "work" } }, { value: { $regex: "@example\\.com" } }] } }
    });
});

// Negation logic
test('double negation', () => {
    expect(toMongo('not (not (title pr))')).toEqual({
        title: { $exists: true }
    });
});

test('De Morgan or', () => {
    // not (A or B) -> $nor: [A, B]
    expect(toMongo('not (title pr or userType eq "Employee")')).toEqual({
        $nor: [
            { title: { $exists: true } },
            { userType: { $eq: "Employee" } }
        ]
    });
});

test('De Morgan and', () => {
    // not (A and B) -> (not A) or (not B)
    expect(toMongo('not (title pr and userType eq "Employee")')).toEqual({
        $or: [
            { title: { $exists: false } }, // not pr
            { userType: { $ne: "Employee" } } // not eq
        ]
    });
});

test('mapPath option', () => {
    const options = {
        mapPath: (path: string) => path === 'userName' ? 'username' : path
    };
    expect(toMongo('userName eq "bjensen"', options)).toEqual({ username: { $eq: "bjensen" } });
});

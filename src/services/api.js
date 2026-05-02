import axios from "axios";
const B = "http://localhost:8080/api";
const p = (user_id, extra = {}) => ({ params: { user_id, ...extra } });

export const getAuthUrl  = ()           => axios.get(`${B}/auth/login/`).then(r => r.data.auth_url);
export const getClusters = (uid)        => axios.get(`${B}/clusters/`, p(uid)).then(r => r.data);
export const getAccounts = (uid, cl)    => axios.get(`${B}/accounts/`, p(uid, { cluster: cl })).then(r => r.data);
export const getProjects = (uid, cl, ac)=> axios.get(`${B}/projects/`, p(uid, { cluster: cl, account: ac })).then(r => r.data);
export const getEmployees= (uid, cl, ac, pr) => axios.get(`${B}/employees/`, p(uid, { cluster: cl, account: ac, project: pr })).then(r => r.data);
export const getTRFs     = (uid, cl, ac, pr, em) => axios.get(`${B}/trfs/`, p(uid, { cluster: cl, account: ac, project: pr, employee: em })).then(r => r.data);
export const getTRFsGrouped = (uid) => axios.get(`${B}/trfs/grouped/`, p(uid)).then(r => r.data);
export const getAccountProjectList = (uid, listId, extra = {}) => {
  const params = { ...extra };
  if (listId) params.list_id = listId;
  return axios.get(`${B}/lists/account-project/`, p(uid, params)).then(r => r.data);
};
export const getInvoices = (uid, rid, owner) =>
  axios.get(`${B}/invoices/${rid}/`, p(uid, owner ? { owner } : {})).then(r => r.data);
export const getReceiptUrl=(uid, rid)   => axios.get(`${B}/invoices/${rid}/receipt/`, p(uid)).then(r => r.data.url);
export const getEntryReceiptUrl=(uid, eid)=> axios.get(`${B}/invoices/entries/${eid}/receipt/`, p(uid)).then(r => r.data.url);

export async function loginWithPassword(username, password) {
  const r = await fetch(`${B}/auth/password/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!r.ok) throw new Error("login failed");
  return r.json();
}
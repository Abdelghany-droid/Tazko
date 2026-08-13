export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type AppStackParamList = {
  Dashboard: undefined;
  AddTask: undefined;
  TaskDetails: { taskId: string };
};

export type RootStackParamList = AuthStackParamList & AppStackParamList;

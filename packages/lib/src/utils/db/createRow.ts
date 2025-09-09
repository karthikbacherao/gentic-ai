import axios from 'axios';
import serverLogger from '@repo/lib/loggly/server';

// Example usage:
// createTaskRow(
//   {
//     taskId: 'task-1234',
//     task: 'Process data',
//     status: 'Completed',
//     result: 'Success',
//     startTime: new Date(),
//     endTime: new Date(),
//     model: 'Node A',
//     parentTaskId: null,
//   },
//   'https://example.com/api/create-task'
// );

/**
 * Creates a task row in the Prisma database using a Vercel serverless function.
 * @param {Object} params - Task data to be sent to the serverless function.
 * @param {string} params.taskId - Unique ID for the task.
 * @param {string} params.task - The name or description of the task.
 * @param {string} params.status - The current status of the task (e.g., 'Completed', 'Failed').
 * @param {string} params.result - The result or output of the task.
 * @param {Date} params.startTime - The start time of the task.
 * @param {Date} [params.endTime] - The end time of the task.
 * @param {string} params.model - The model or node assigned to the task.
 * @param {string} [params.parentTaskId] - ID of the parent task, if this is a subtask.
 * @param {string} serverlessFunctionUrl - The URL of the Vercel serverless function.
 * @returns {Promise<Object>} - The response from the serverless function.
 */
export async function createTaskRow(
  { taskId, task, status, result, startTime, endTime, model, node, parentTaskId, userId="clxwy0kqc0016m3wsnaf8lma6" },
  serverlessFunctionUrl
) {
  try {

    // Prepare the payload
    const payload = {
      id: taskId,
      task,
			userId ,
      status,
      result,
      startTime,
      endTime,
			node,
      model,
      parentTaskId,
    };

		serverLogger.info('create task row- ', payload);
    // Post the payload to the serverless function
    const response = await axios.post(serverlessFunctionUrl, payload);

    return response.data;
  } catch (error) {
    // Log the error and rethrow it
    serverLogger.error('Error creating task row:', error.response?.data || error.message);
    throw error;
  }
}

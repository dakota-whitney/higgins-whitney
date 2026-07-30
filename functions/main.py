# Import libraries
from firebase_functions import https_fn
from firebase_functions.options import set_global_options
from firebase_admin import initialize_app
from google.oauth2 import service_account
# import google.auth
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
import os
import json

# Set options for Firebase functions
set_global_options(
    region='us-east1',
    max_instances=10,
    secrets=['RSVP_SHEET_ID']
)

# Initialize Firebase app instance
initialize_app()

# Initialize Google Sheets service
# os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = 'service_account.json'
# credentials = google.auth.default(scopes=['https://www.googleapis.com/auth/spreadsheets'])
credentials = service_account.Credentials.from_service_account_file(
    filename = 'service_account.json',
    scopes = ['https://www.googleapis.com/auth/spreadsheets']
)

service = build('sheets', 'v4', credentials=credentials)
sheets = service.spreadsheets()

@https_fn.on_request()
def get_rsvps(req: https_fn.Request) -> https_fn.Response:
    """ Retrieves all RSVPs from RSVP Google Sheet """
    rsvp_req = sheets.values().get(
        spreadsheetId = os.environ['RSVP_SHEET_ID'],
        range = 'Sheet1'
    )

    try:
        rsvp_res = rsvp_req.execute()
    except HttpError as error:
        raise https_fn.HttpsError(
            code = https_fn.FunctionsErrorCode.UNKNOWN,
            message = str(error)
        )

    print(rsvp_res)

    columns = rsvp_res['values'][0]
    rsvps = rsvp_res['values'][1:]

    rsvps = [dict(zip(columns, rsvp)) for rsvp in rsvps]
    rsvp_json = json.dumps(rsvps)
    
    return https_fn.Response(rsvp_json, content_type='application/json')

@https_fn.on_request()
def update_rsvp(req: https_fn.Request) -> https_fn.Response:
    """ Updates an RSVP using data from the RSVP form """
    req = req.get_json()
    print(req)

    rsvp_sheet = os.environ['RSVP_SHEET_ID']
    row = req['row']

    rsvp_info = [
        req['guest1-attending'],
        req['guest1-meal'],
        req['guest2-attending'],
        req['guest2-meal']
    ]

    update_req = sheets.values().update(
        spreadsheetId = rsvp_sheet,
        range = f'C{row}:F{row}',
        valueInputOption = 'USER_ENTERED',
        body = {'values': [rsvp_info]}
    )

    try:
        update_res = update_req.execute()
    except HttpError as error:
        raise https_fn.HttpsError(
            code = https_fn.FunctionsErrorCode.UNKNOWN,
            message = str(error)
        )

    update_res = json.dumps(update_res)
    return https_fn.Response(update_res, content_type='application/json')
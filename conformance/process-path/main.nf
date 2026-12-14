process SIEVE {
    input:
    path reading

    output:
    path 'treated.json'

    script:
    """
    station sieve --in ${reading} --out treated.json
    """
}

workflow {
    readings = channel.fromPath('map/tiles/*.json')
    SIEVE(readings).view { f -> f.text }
}
